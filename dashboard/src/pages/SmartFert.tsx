import {
  Cpu,
  Settings,
  Gauge,
  Power,
  RefreshCw,
  Package,
  Scale,
  Thermometer,
  Droplets,
  FlaskConical,
  Wind,
  Leaf,
} from "lucide-react";
import { useEffect, useState } from "react";

import MainLayout from "../components/MainLayout";
import TableData from "../components/TabelData";
import Chart from "../components/Chart";
import Card from "../components/Card";

const API = import.meta.env.VITE_API_URL;

export default function SmartFert() {
  // ================= STATUS =================
  const [statusLoadcell, setStatusLoadcell] = useState(0);
  const [statusPencacah, setStatusPencacah] = useState(0);
  const [rpm, setRpm] = useState(0);
  const [isOn, setIsOn] = useState(false);

  const [ph, setPh] = useState(0);
  const [gas, setGas] = useState(0);
  const [suhu, setSuhu] = useState(0);
  const [kelembaban, setKelembaban] = useState(0);
  const [kematangan, setKematangan] = useState("Mentah");

  // ================= LOADCELL =================
  const [chartData, setChartData] = useState<any[]>([]);
  const [tableData, setTableData] = useState<any[]>([]);
  const [totalMonth, setTotalMonth] = useState(0);
  const [lastWeight, setLastWeight] = useState(0);

  // ================= FILTER =================
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // ================= INIT =================
  useEffect(() => {
    fetchStatus();
    fetchRPM();
    fetchToday();
    fetchTotalMonth();
    fetchLastWeight();
    fetchSensor();

    const interval = setInterval(() => {
      fetchStatus();
      fetchRPM();
      fetchLastWeight();
      fetchSensor();
    }, 500);

    return () => clearInterval(interval);
  }, []);

  // ================= AUTO FILTER =================
  useEffect(() => {
    // Jika dua tanggal sudah dipilih → ambil range
    if (startDate && endDate) {
      fetchByRange();
    }

    // Jika filter dikosongkan → kembali ke data hari ini
    if (!startDate && !endDate) {
      fetchToday();
    }
  }, [startDate, endDate]);

  // ================= FETCH STATUS =================
  const fetchStatus = async () => {
    const res = await fetch(`${API}/aksi`);
    const data = await res.json();

    setStatusLoadcell(data.status_loadcell);
    setStatusPencacah(data.status_pencacah);
    setIsOn(data.status_pencacah === 1);
  };

  const fetchRPM = async () => {
    const res = await fetch(`${API}/data/rpm`);
    const data = await res.json();
    setRpm(data.rpm);
  };

  const fetchSensor = async () => {
    const res = await fetch(`${API}/data`);
    const data = await res.json();

    setPh(data.ph);
    setGas(data.gas);
    setSuhu(data.suhu);
    setKelembaban(data.kelembaban);
    setKematangan(data.kematangan);
  };

  // ================= KONTROL =================
  const togglePencacah = async () => {
    await fetch(`${API}/aksi/button`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ button_start: 1 }), // 🔴 SELALU 1
    });
  };

  // ================= LOADCELL =================
  const fetchToday = async () => {
    const res = await fetch(`${API}/loadcell/today`);
    const data = await res.json();

    setChartData(data);
    setTableData(data);
  };

  const fetchTotalMonth = async () => {
    const res = await fetch(`${API}/loadcell/month`);
    const data = await res.json();
    setTotalMonth(data.total);
  };

  const fetchByRange = async () => {
    if (!startDate || !endDate) return;

    const res = await fetch(
      `${API}/loadcell/range?start=${startDate}&end=${endDate}`
    );
    const data = await res.json();
    setTableData(data);
  };

  const fetchLastWeight = async () => {
    const res = await fetch(`${API}/loadcell/last`);
    const data = await res.json();
    setLastWeight(Number(data.berat || 0));
  };

  // ================= TABLE COLUMN =================
  const columns = [
    {
      label: "Tanggal",
      key: "tanggal",
      format: (val: string) => formatTanggal(val),
    },
    {
      label: "Jam",
      key: "jam",
      format: (val: string) => formatJam(val),
    },
    {
      label: "Berat",
      key: "berat",
      format: (val: number) => formatBerat(val),
    },
  ];

  const totalBeratTabel = tableData.reduce(
    (sum, row) => sum + Number(row.berat || 0),
    0
  );

  const bulanTahun = new Date().toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
  });

  const formatTanggal = (tanggal: string) => {
    return new Date(tanggal).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const formatJam = (jam: string) => {
    return `${jam} WIB`;
  };

  const formatBerat = (berat: number) => {
    return `${berat} Kg`;
  };

  return (
    <MainLayout title="Monitoring Mesin Pencacah">
      {/* ================= STATUS ================= */}
      <h3 className="text-sm font-semibold text-gray-500 mt-8 mb-3">
        Status & Performa Mesin
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        <Card
          title="Status Load Cell"
          value={statusLoadcell ? "Terhubung" : "Tidak Terhubung"}
          icon={<Cpu size={22} />}
        />

        <Card
          title="Status Mesin"
          value={statusPencacah ? "ON" : "OFF"}
          icon={<Settings size={22} />}
        />

        <Card
          title="Kecepatan"
          value={`${rpm} rpm`}
          icon={<Gauge size={22} />}
        />
      </div>
      <h3 className="text-sm font-semibold text-gray-500 mt-5 mb-3">
        Data Produksi
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mb-3">
        <Card
          title="pH"
          value={ph.toFixed(1)}
          icon={<FlaskConical size={22} />}
        />

        <Card
          title="Kadar Gas"
          value={`${gas} ppm`}
          icon={<Wind size={22} />}
        />

        <Card
          title="Suhu"
          value={`${suhu} °C`}
          icon={<Thermometer size={22} />}
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mb-6">
        <Card
          title="Kelembaban"
          value={`${kelembaban} %`}
          icon={<Droplets size={22} />}
        />

        <Card title="Kematangan" value={kematangan} icon={<Leaf size={22} />} />

        <Card
          title="Berat Terakhir"
          value={`${lastWeight} Kg`}
          icon={<Scale size={22} />}
        />
      </div>

      {/* ================= KONTROL ================= */}
      <div className="bg-white rounded-xl shadow p-5 mb-6 w-full">
        <h3 className="font-semibold mb-3">Kontrol Pencacah</h3>

        <button
          onClick={togglePencacah}
          className={`
            w-full sm:w-1/3 md:w-1/4 lg:w-[15%]
            ${
              isOn
                ? "bg-green-600 hover:bg-green-700"
                : "bg-red-600 hover:bg-red-700"
            }
            transition active:scale-[0.98]
            text-white rounded-xl py-4 font-semibold
            flex items-center justify-center gap-3 shadow
        `}
        >
          <Power size={20} />
          {isOn ? "ON" : "OFF"}
        </button>
      </div>

      {/* ================= GRAFIK & TOTAL ================= */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        {/* ===== GRAFIK ===== */}
        <div className="md:col-span-2 bg-white rounded-xl shadow p-4">
          <h3 className="font-semibold mb-3">Grafik Penimbangan Hari Ini</h3>

          {mounted && chartData.length > 0 ? (
            <div className="w-full min-h-[260px]">
              <Chart
                data={chartData.map((d) => ({
                  jam: d.jam,
                  berat: Number(d.berat),
                }))}
              />
            </div>
          ) : (
            <div className="w-full min-h-[260px] flex items-center justify-center text-sm text-gray-400">
              Tidak ada data hari ini...
            </div>
          )}
        </div>

        {/* ===== TOTAL BULAN ===== */}
        <div className="bg-red-600 text-white rounded-xl p-6 relative overflow-hidden">
          <div className="absolute top-4 right-4 opacity-25">
            <Package size={90} />
          </div>

          <span className="text-sm opacity-90">Total Bulan Ini</span>

          <h2 className="text-3xl font-bold mt-2">
            {Number(totalMonth).toFixed(2)} Kg
          </h2>

          <span className="text-sm opacity-90 mt-1">{bulanTahun}</span>
        </div>
      </div>

      {/* ================= RIWAYAT ================= */}
      <div className="bg-white rounded-xl shadow p-4">
        <h3 className="font-semibold mb-4">Riwayat Penimbangan</h3>

        {/* FILTER (AUTO) */}
        <div className="flex flex-wrap md:flex-nowrap items-center gap-3 mb-4">
          {/* START DATE */}
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="h-10 border border-gray-200 shadow rounded-lg px-3 text-sm"
          />

          {/* END DATE */}
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="h-10 border border-gray-200 shadow rounded-lg px-3 text-sm"
          />

          {/* SYNC INDICATOR */}
          <div className="flex items-center gap-2 h-10">
            <RefreshCw size={26} className="animate-spin text-red-600" />
            <span className="text-sm text-gray-500">Sync Data</span>
          </div>
        </div>

        <TableData columns={columns} data={tableData}>
          <tfoot>
            <tr className="bg-red-50 border-t border-red-200">
              <td
                colSpan={2}
                className="px-4 py-3 text-right font-semibold text-gray-700"
              >
                Total Berat
              </td>
              <td className="px-4 py-3 font-bold text-red-600">
                {totalBeratTabel.toFixed(2)} Kg
              </td>
            </tr>
          </tfoot>
        </TableData>
      </div>
    </MainLayout>
  );
}
