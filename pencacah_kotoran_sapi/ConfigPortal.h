#pragma once
#include <WiFi.h>
#include <WebServer.h>
#include <Preferences.h>

struct WiFiConfig {
  char ssid[32];
  char password[32];
};

class ConfigPortal {
public:
  ConfigPortal();
  void begin();
  void startAccessPoint();
  void handleClient();
  void getConfig(WiFiConfig &out);
  bool isWiFiConnected();
  void tryReconnect();
private:
  Preferences prefs;
  WebServer server;
  WiFiConfig config;
  void setupRoutes();
  void handleRoot();
  void handleSave();
  void saveConfig(const WiFiConfig &cfg);
};
