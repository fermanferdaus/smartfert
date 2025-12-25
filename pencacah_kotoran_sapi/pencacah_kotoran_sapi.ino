#include <Arduino.h>
#include "HX711.h"
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <Preferences.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include "ConfigPortal.h"
#include "esp_task_wdt.h"

// ================= PIN =================
#define HX711_DOUT 4
#define HX711_SCK 9
#define HALL_PIN 10
#define BTN_1 12
#define LCD_SDA 8
#define LCD_SCL 3
#define BTN_2 11
#define RELAY_PIN 17
#define BUZZER_PIN 5

// ================= OBJECT =================
HX711 scale;
LiquidCrystal_I2C lcd(0x27, 20, 4);
Preferences prefs;
ConfigPortal wifiPortal;
WiFiConfig wifiCfg;

// ================= MODE =================
enum SystemMode {
  MODE_NORMAL,
  MODE_CALIBRATION,
  MODE_MESSAGE
};

SystemMode currentMode = MODE_NORMAL;

// ================= GLOBAL =================
volatile uint32_t hallPulses = 0;

float weightKg = 0.0;
float rpm = 0.0;

bool loadcellConnected = false;
bool prevLoadcellConnected = false;
bool pendingTare = false;
bool lastMachineStateLocal = false;

float calibrationFactor = 30.65647;
const uint8_t pulsesPerRev = 1;

// loadcell detect
#define RAW_VARIATION_THRESHOLD 80
#define RAW_SAMPLE_COUNT 6
#define LC_DEBOUNCE_COUNT 3
#define LC_DISCONNECT_COUNT 10

uint8_t lcStableCount = 0;
bool lastDetectedState = false;

uint8_t connectCount = 0;
uint8_t disconnectCount = 0;

// buzzer
enum BuzzerPattern {
  BUZZ_NONE,
  BUZZ_BEEP,
  BUZZ_BEEP2,
  BUZZ_BEEP3,
  BUZZ_WIFI_LOOP
};

volatile BuzzerPattern buzzerRequest = BUZZ_NONE;

// button
uint32_t btnPressStart = 0;
bool btnHandled = false;

bool machineOn = false;
bool btn2LastState = HIGH;

#define BTN_LONG_PRESS_MS 10000
#define BTN_SHORT_PRESS_MS 300

volatile bool sendWeightRequest = false;
float weightToSend = 0;

bool lastLoadcellStatus = false;
bool lastMachineStatus = false;

int lastButtonStart = -1;
bool startupSyncDone = false;

// WiFi config
enum WiFiState {
  WIFI_DISCONNECTED,
  WIFI_CONNECTING,
  WIFI_CONNECTED
};

volatile WiFiState wifiState = WIFI_DISCONNECTED;

// Konfigurasi API
const char *API_URL = "https://api.smartfert.stegoiot.id/api/loadcell";
const char *API_RPM_URL = "https://api.smartfert.stegoiot.id/api/data/rpm";
const char *API_STATUS_PENCACAH = "https://api.smartfert.stegoiot.id/api/aksi/status-pencacah";
const char *API_STATUS_LOADCELL = "https://api.smartfert.stegoiot.id/api/aksi/status-loadcell";
const char *API_GET_AKSI = "https://api.smartfert.stegoiot.id/api/aksi";

// ================= ISR =================
void IRAM_ATTR hallISR() {
  hallPulses++;
}

// ================= HX711 =================
void initHX711() {
  scale.begin(HX711_DOUT, HX711_SCK);
  while (!scale.is_ready()) vTaskDelay(10);
  scale.set_scale(calibrationFactor);
}

bool detectLoadcellInstant() {
  long minRaw = 0, maxRaw = 0;
  long avg = 0;

  for (int i = 0; i < RAW_SAMPLE_COUNT; i++) {
    long r = scale.read();

    // ===== DETEKSI PUTUS KERAS =====
    if (r == 8388607 || r == -8388608) {
      return false;  // pasti tidak ada loadcell
    }

    avg += r;

    if (i == 0) minRaw = maxRaw = r;
    else {
      if (r < minRaw) minRaw = r;
      if (r > maxRaw) maxRaw = r;
    }

    vTaskDelay(pdMS_TO_TICKS(8));
  }

  avg /= RAW_SAMPLE_COUNT;

  // ===== RANGE VALID (ANTI FLOATING) =====
  if (abs(avg) < 10000) {
    return false;
  }

  // ===== VARIASI MINIMAL =====
  return abs(maxRaw - minRaw) > RAW_VARIATION_THRESHOLD;
}

// ================= RPM =================
float calculateRPM(uint32_t pulses, uint32_t intervalMs) {
  return (pulses * 60000.0) / (pulsesPerRev * intervalMs);
}

// Setup Pin
void setupPinsAndInterrupts() {
  pinMode(HALL_PIN, INPUT_PULLUP);
  pinMode(BTN_1, INPUT_PULLUP);
  pinMode(BTN_2, INPUT_PULLUP);
  pinMode(RELAY_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);

  attachInterrupt(digitalPinToInterrupt(HALL_PIN), hallISR, FALLING);
  digitalWrite(RELAY_PIN, HIGH);
  digitalWrite(BUZZER_PIN, LOW);
}

// Load preferences (kalibrasi)
void loadPreferences() {
  prefs.begin("loadcell", true);
  calibrationFactor = prefs.getFloat("cal", calibrationFactor);
  prefs.end();
}

// Init hardware utama
void initHardware() {
  initHX711();
  initLCD();
}

// Koneksi WiFi + tampilan LCD
void connectWiFiWithLCD() {
  if (strlen(wifiCfg.ssid) == 0) {
    wifiState = WIFI_DISCONNECTED;
    return;
  }

  wifiState = WIFI_CONNECTING;

  WiFi.begin(wifiCfg.ssid, wifiCfg.password);
}

// Sinkronisasi state awal
void forceInitialState() {
  machineOn = false;
  lastMachineStatus = false;
  lastButtonStart = -1;

  // sinkron edge detector tombol
  btn2LastState = digitalRead(BTN_2);

  // kirim status awal ke server
  sendStatusToAPI(
    API_STATUS_PENCACAH,
    "status_pencacah",
    0);

  Serial.println("Startup: mesin dipaksa OFF dan status dikirim");
  startupSyncDone = true;
}

// Buat semua task FreeRTOS
void createTasks() {
  xTaskCreatePinnedToCore(TaskLoadcell, "Loadcell", 4096, NULL, 2, NULL, 1);
  xTaskCreatePinnedToCore(TaskRPM, "RPM", 2048, NULL, 2, NULL, 1);
  xTaskCreatePinnedToCore(TaskLCD, "LCD", 2048, NULL, 1, NULL, 0);
  xTaskCreatePinnedToCore(TaskButton, "Button", 2048, NULL, 2, NULL, 0);
  xTaskCreatePinnedToCore(TaskMachine, "Machine", 2048, NULL, 2, NULL, 0);
  xTaskCreatePinnedToCore(TaskSendBerat, "API", 4096, NULL, 1, NULL, 1);
  xTaskCreatePinnedToCore(TaskSendRPM, "SendRPM", 4096, NULL, 1, NULL, 1);
  xTaskCreatePinnedToCore(TaskSendStatus, "SendStatus", 4096, NULL, 1, NULL, 1);
  xTaskCreatePinnedToCore(TaskRemoteControl, "RemoteControl", 4096, NULL, 1, NULL, 1);
  xTaskCreatePinnedToCore(TaskBuzzer, "Buzzer", 1024, NULL, 1, NULL, 0);
  xTaskCreatePinnedToCore(TaskWiFiSupervisor, "WiFiSupervisor", 2048, NULL, 1, NULL, 0);
}

// buzzer
void buzzerBeep(uint8_t count, uint16_t onMs = 120, uint16_t offMs = 120) {
  for (uint8_t i = 0; i < count; i++) {
    digitalWrite(BUZZER_PIN, HIGH);
    vTaskDelay(pdMS_TO_TICKS(onMs));
    digitalWrite(BUZZER_PIN, LOW);
    if (i < count - 1) vTaskDelay(pdMS_TO_TICKS(offMs));
  }
}

// ================= LCD =================
void initLCD() {
  Wire.begin(LCD_SDA, LCD_SCL);
  lcd.begin();
  lcd.backlight();
}

void lcdCenterText(uint8_t row, const char *text) {
  lcd.setCursor(0, row);
  lcd.print("                    ");
  lcd.setCursor((20 - strlen(text)) / 2, row);
  lcd.print(text);
}

void lcdCalibrationScreen(const char *line1, const char *line2) {
  lcd.clear();
  lcdCenterText(1, line1);
  lcdCenterText(2, line2);
}

void lcdMessageInstant(const char *line1, const char *line2) {
  currentMode = MODE_MESSAGE;
  lcd.clear();
  lcdCenterText(1, line1);
  lcdCenterText(2, line2);
}

void lcdClearRow(uint8_t row) {
  lcd.setCursor(0, row);
  lcd.print("                    "); // 20 spasi
}

void lcdNormal() {
  lcdClearRow(0);
  lcd.setCursor(0, 0);
  lcd.print("Load Cell :");
  lcd.print(loadcellConnected ? "TERHUBUNG" : "TIDAK ADA");

  lcdClearRow(1);
  lcd.setCursor(0, 1);
  lcd.print("Mesin     :");
  lcd.print(machineOn ? "AKTIF" : "MATI");

  lcdClearRow(2);
  lcd.setCursor(0, 2);
  lcd.print("Berat     :");
  lcd.print(weightKg, 2);
  lcd.print(" kg");

  lcdClearRow(3);
  lcd.setCursor(0, 3);
  lcd.print("Kecepatan :");
  lcd.print((int)rpm);
  lcd.print(" rpm");
}

void lcdCalib(const char *msg) {
  lcd.clear();
  lcd.setCursor(0, 1);
  lcd.print(msg);
}

// ================= CALIBRATION =================
void runCalibration() {
  lcdCalibrationScreen("MODE KALIBRASI", "Siapkan alat");
  vTaskDelay(pdMS_TO_TICKS(2000));

  lcdCalibrationScreen("Lepas beban", "Dari timbangan");
  vTaskDelay(pdMS_TO_TICKS(2000));
  scale.tare(30);

  lcdCalibrationScreen("Pasang beban", "1 KG");
  vTaskDelay(pdMS_TO_TICKS(8000));

  long raw = scale.get_units(30);
  calibrationFactor = raw / 1000.0;

  prefs.begin("loadcell", false);
  prefs.putFloat("cal", calibrationFactor);
  prefs.end();

  scale.set_scale(calibrationFactor);

  lcdCalibrationScreen("Kalibrasi OK", "");
  vTaskDelay(pdMS_TO_TICKS(1500));

  lcdCalibrationScreen("Lepaskan beban", "");
  vTaskDelay(pdMS_TO_TICKS(2000));

  pendingTare = true;
  currentMode = MODE_NORMAL;
}

// Connect server
bool sendWeightToAPI(float beratKg) {
  if (WiFi.status() != WL_CONNECTED) return false;

  HTTPClient http;
  http.setTimeout(5000);
  http.begin(API_URL);
  http.addHeader("Content-Type", "application/json");

  String payload = "{\"berat\":" + String(beratKg, 2) + "}";

  int httpResponseCode = http.POST(payload);
  http.end();

  return (httpResponseCode >= 200 && httpResponseCode < 300);
}

bool sendRPMToAPI(float rpmValue) {
  if (WiFi.status() != WL_CONNECTED) return false;

  HTTPClient http;
  http.setTimeout(3000);
  http.begin(API_RPM_URL);
  http.addHeader("Content-Type", "application/json");

  String payload = "{\"rpm\":" + String((int)rpmValue) + "}";

  int httpResponseCode = http.POST(payload);
  http.end();

  return (httpResponseCode >= 200 && httpResponseCode < 300);
}

bool sendStatusToAPI(const char *url, const char *key, int value) {
  if (WiFi.status() != WL_CONNECTED) return false;

  HTTPClient http;
  http.setTimeout(3000);
  http.begin(url);
  http.addHeader("Content-Type", "application/json");

  String payload = String("{\"") + key + "\":" + value + "}";

  int httpResponseCode = http.POST(payload);
  http.end();

  return (httpResponseCode >= 200 && httpResponseCode < 300);
}

bool fetchButtonStart(int &value) {
  if (WiFi.status() != WL_CONNECTED) return false;

  HTTPClient http;
  http.setTimeout(3000);
  http.begin(API_GET_AKSI);

  int httpCode = http.GET();
  if (httpCode != 200) {
    http.end();
    return false;
  }

  String payload = http.getString();
  http.end();

  // cari "button_start":0 atau 1
  int idx = payload.indexOf("\"button_start\":");
  if (idx < 0) return false;

  int valIdx = idx + strlen("\"button_start\":");
  value = payload.substring(valIdx).toInt();

  return (value == 0 || value == 1);
}

// ================= TASK =================
void TaskLoadcell(void *pv) {
  for (;;) {
    if (currentMode == MODE_CALIBRATION) {
      runCalibration();
      vTaskDelay(pdMS_TO_TICKS(500));
      continue;
    }

    bool detectedNow = detectLoadcellInstant();

    if (detectedNow) {
      connectCount++;
      disconnectCount = 0;
    } else {
      disconnectCount++;
      connectCount = 0;
    }

    if (!loadcellConnected && connectCount >= 2) {
      loadcellConnected = true;
      pendingTare = true;
    }

    if (loadcellConnected && disconnectCount >= LC_DISCONNECT_COUNT) {
      loadcellConnected = false;
    }

    prevLoadcellConnected = loadcellConnected;

    if (pendingTare && loadcellConnected) {
      vTaskDelay(pdMS_TO_TICKS(300));
      scale.tare(20);
      weightKg = 0;
      pendingTare = false;
    }

    if (loadcellConnected && !pendingTare) {
      float g = scale.get_units(10);
      if (g <= 100.0f) {
        weightKg = 0.0f;
      } else {
        weightKg = g / 1000.0f;
      }
    } else weightKg = 0;

    vTaskDelay(pdMS_TO_TICKS(200));
  }
}

void TaskRPM(void *pv) {
  uint32_t lastTime = millis();
  for (;;) {
    vTaskDelay(pdMS_TO_TICKS(1000));

    uint32_t now = millis();
    uint32_t elapsed = now - lastTime;

    noInterrupts();
    uint32_t pulses = hallPulses;
    hallPulses = 0;
    interrupts();

    rpm = calculateRPM(pulses, elapsed);
    if (rpm < 5) rpm = 0;
    lastTime = now;
  }
}

void TaskLCD(void *pv) {
  static WiFiState lastWiFiState = WIFI_DISCONNECTED;

  for (;;) {
    if (wifiState != lastWiFiState) {
      lastWiFiState = wifiState;

      if (wifiState == WIFI_CONNECTING) {
        lcd.clear();
        lcdCenterText(1, "Menghubungkan ke");
        lcdCenterText(2, wifiCfg.ssid[0] ? wifiCfg.ssid : "Belum diset");
      }

      else if (wifiState == WIFI_CONNECTED) {
        lcd.clear();
        lcdCenterText(1, "Terhubung ke");
        lcdCenterText(2, wifiCfg.ssid);
        vTaskDelay(pdMS_TO_TICKS(1500));
      }
    }

    if (currentMode == MODE_NORMAL && wifiState == WIFI_CONNECTED) {
      lcdNormal();
    }

    vTaskDelay(pdMS_TO_TICKS(300));
  }
}

void TaskButton(void *pv) {
  for (;;) {
    bool btnState = digitalRead(BTN_1);

    // Tombol ditekan
    if (btnState == LOW) {
      if (btnPressStart == 0) {
        btnPressStart = millis();
        btnHandled = false;
      }

      // LONG PRESS → KALIBRASI
      if (!btnHandled && millis() - btnPressStart >= BTN_LONG_PRESS_MS) {
        btnHandled = true;
        currentMode = MODE_CALIBRATION;
        buzzerRequest = BUZZ_BEEP2;
        Serial.println("Masuk mode kalibrasi");
      }
    }
    // Tombol dilepas
    else {
      if (btnPressStart > 0) {
        uint32_t pressDuration = millis() - btnPressStart;

        // SHORT PRESS → REQUEST KIRIM DATA
        if (pressDuration >= BTN_SHORT_PRESS_MS && pressDuration < BTN_LONG_PRESS_MS && currentMode == MODE_NORMAL && loadcellConnected) {
          Serial.println("Request kirim data berat");
          weightToSend = weightKg;
          sendWeightRequest = true;
        }
      }

      btnPressStart = 0;
      btnHandled = false;
    }

    vTaskDelay(pdMS_TO_TICKS(50));
  }
}

void TaskMachine(void *pv) {
  static bool lastMachineStateLocal = false;

  for (;;) {
    bool btnState = digitalRead(BTN_2);

    // === TOGGLE DARI TOMBOL ===
    if (btn2LastState == HIGH && btnState == LOW) {
      if (currentMode == MODE_NORMAL && loadcellConnected) {
        machineOn = !machineOn;
      }
    }
    btn2LastState = btnState;

    // === INTERLOCK (MENANG MUTLAK) ===
    if (currentMode != MODE_NORMAL || !loadcellConnected) {
      machineOn = false;
    }

    // === STATUS MESIN BERUBAH → BEEP 1x ===
    if (machineOn != lastMachineStateLocal) {
      lastMachineStateLocal = machineOn;
      buzzerRequest = BUZZ_BEEP;
    }

    digitalWrite(RELAY_PIN, machineOn ? LOW : HIGH);
    vTaskDelay(pdMS_TO_TICKS(50));
  }
}

void TaskSendBerat(void *pv) {
  for (;;) {
    if (sendWeightRequest) {
      sendWeightRequest = false;

      currentMode = MODE_MESSAGE;

      bool success = sendWeightToAPI(weightToSend);

      if (success) {
        buzzerRequest = BUZZ_BEEP2;
        lcd.clear();
        lcdCenterText(1, "BERAT DIKIRIM");
        lcdCenterText(2, "BERHASIL");
      } else {
        lcd.clear();
        lcdCenterText(1, "BERAT DIKIRIM");
        lcdCenterText(2, "GAGAL");
      }

      vTaskDelay(pdMS_TO_TICKS(300));
      currentMode = MODE_NORMAL;
    }
    vTaskDelay(pdMS_TO_TICKS(50));
  }
}

void TaskSendRPM(void *pv) {
  for (;;) {
    float rpmSnapshot = rpm;  // ambil nilai terbaru

    bool success = sendRPMToAPI(rpmSnapshot);

    Serial.print("Kirim RPM: ");
    Serial.print(rpmSnapshot);
    Serial.print(" -> ");
    Serial.println(success ? "OK" : "GAGAL");

    // interval kirim (samakan dengan TaskRPM)
    vTaskDelay(pdMS_TO_TICKS(1000));
  }
}

void TaskSendStatus(void *pv) {
  for (;;) {
    // ===== LOADCELL =====
    if (loadcellConnected != lastLoadcellStatus) {
      lastLoadcellStatus = loadcellConnected;

      int value = loadcellConnected ? 1 : 0;
      bool ok = sendStatusToAPI(
        API_STATUS_LOADCELL,
        "status_loadcell",
        value);

      Serial.print("Status Loadcell -> ");
      Serial.print(value);
      Serial.print(" | ");
      Serial.println(ok ? "OK" : "GAGAL");
    }

    // ===== MESIN / PENCACAH =====
    if (machineOn != lastMachineStatus) {
      lastMachineStatus = machineOn;

      int value = machineOn ? 1 : 0;
      bool ok = sendStatusToAPI(
        API_STATUS_PENCACAH,
        "status_pencacah",
        value);

      Serial.print("Status Pencacah -> ");
      Serial.print(value);
      Serial.print(" | ");
      Serial.println(ok ? "OK" : "GAGAL");
    }

    vTaskDelay(pdMS_TO_TICKS(500));
  }
}

void TaskRemoteControl(void *pv) {
  for (;;) {
    // TUNGGU SAMPAI STARTUP SELESAI
    if (!startupSyncDone) {
      vTaskDelay(pdMS_TO_TICKS(500));
      continue;
    }

    int buttonStart;

    if (fetchButtonStart(buttonStart)) {

      // hanya proses jika nilainya berubah
      if (buttonStart != lastButtonStart) {
        lastButtonStart = buttonStart;

        Serial.print("Remote button_start = ");
        Serial.println(buttonStart);

        if (currentMode == MODE_NORMAL && loadcellConnected) {
          machineOn = (buttonStart == 1);
          btn2LastState = digitalRead(BTN_2);
        }
      }
    }
    // polling interval
    vTaskDelay(pdMS_TO_TICKS(500));
  }
}

void TaskBuzzer(void *pv) {
  for (;;) {
    switch (buzzerRequest) {
      case BUZZ_BEEP:
        buzzerBeep(1);
        buzzerRequest = BUZZ_NONE;
        break;

      case BUZZ_BEEP2:
        buzzerBeep(2);
        buzzerRequest = BUZZ_NONE;
        break;

      case BUZZ_BEEP3:
        buzzerBeep(3);
        buzzerRequest = BUZZ_NONE;
        break;

      case BUZZ_WIFI_LOOP:
        while (WiFi.status() != WL_CONNECTED) {
          digitalWrite(BUZZER_PIN, HIGH);
          vTaskDelay(pdMS_TO_TICKS(120));
          digitalWrite(BUZZER_PIN, LOW);
          vTaskDelay(pdMS_TO_TICKS(120));
        }
        buzzerBeep(3);  // langsung bunyi
        buzzerRequest = BUZZ_NONE;
        break;

      default:
        break;
    }
    vTaskDelay(pdMS_TO_TICKS(20));
  }
}

void TaskWiFiSupervisor(void *pv) {
  static uint32_t lastAttempt = 0;
  const uint32_t RECONNECT_INTERVAL = 5000;

  for (;;) {
    if (strlen(wifiCfg.ssid) > 0) {

      if (WiFi.status() != WL_CONNECTED) {

        wifiState = WIFI_CONNECTING;

        uint32_t now = millis();
        if (now - lastAttempt > RECONNECT_INTERVAL) {
          lastAttempt = now;

          Serial.println("[WiFi] Menghubungkan ulang...");
          buzzerRequest = BUZZ_WIFI_LOOP;

          WiFi.disconnect(false);
          WiFi.begin(wifiCfg.ssid, wifiCfg.password);
        }

      } else {
        if (wifiState != WIFI_CONNECTED) {
          wifiState = WIFI_CONNECTED;
          buzzerRequest = BUZZ_BEEP3;
          Serial.println("[WiFi] Terhubung kembali");
        }
      }
    }

    vTaskDelay(pdMS_TO_TICKS(500));
  }
}

// ================= SETUP =================
void setup() {
  Serial.begin(115200);

  esp_task_wdt_config_t wdt_config = {
    .timeout_ms = 10000,  // 10 detik
    .idle_core_mask = (1 << portNUM_PROCESSORS) - 1,
    .trigger_panic = true
  };

  esp_task_wdt_init(&wdt_config);
  esp_task_wdt_add(NULL);  // loop() task

  setupPinsAndInterrupts();
  loadPreferences();
  initHardware();

  wifiPortal.begin();
  wifiPortal.startAccessPoint();
  wifiPortal.getConfig(wifiCfg);

  if (strlen(wifiCfg.ssid) > 0) {
    wifiState = WIFI_CONNECTING;
  }

  createTasks();
  connectWiFiWithLCD();
  forceInitialState();
}

void loop() {
  esp_task_wdt_reset();
  wifiPortal.handleClient();
  delay(2);  // WAJIB untuk WiFi stack
}