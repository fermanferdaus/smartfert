const { db } = require("../config/db");

const getRPM = async (req, res) => {
  try {
    const [rows] = await db.query("SELECT rpm FROM tb_data WHERE id=1");
    res.json(rows[0] || { rpm: 0 });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil data RPM",
    });
  }
};

const updateRPM = async (req, res) => {
  try {
    const { rpm } = req.body;

    if (typeof rpm !== "number") {
      return res.status(400).json({
        success: false,
        message: "RPM harus berupa angka",
      });
    }

    await db.query("UPDATE tb_data SET rpm=? WHERE id=1", [rpm]);

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Gagal update RPM",
    });
  }
};

const getData = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        ph,
        gas,
        suhu,
        kelembaban,
        kematangan
      FROM tb_data
      WHERE id = 1
    `);

    const data = rows[0] || {};

    // ===== KONVERSI KEMATANGAN =====
    let kematanganText = "Tidak Diketahui";

    switch (data.kematangan) {
      case 1:
        kematanganText = "Mentah";
        break;
      case 2:
        kematanganText = "Setengah Matang";
        break;
      case 3:
        kematanganText = "Matang";
        break;
    }

    res.json({
      ph: data.ph || 0,
      gas: data.gas || 0,
      suhu: data.suhu || 0,
      kelembaban: data.kelembaban || 0,
      kematangan: kematanganText, // ← STRING SIAP PAKAI
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil data sensor",
    });
  }
};

const updateData = async (req, res) => {
  try {
    const {
      ph,
      gas,
      suhu,
      kelembaban,
      kematangan,
    } = req.body;

    // ===== VALIDASI DASAR =====
    if (
      typeof ph !== "number" ||
      typeof gas !== "number" ||
      typeof suhu !== "number" ||
      typeof kelembaban !== "number" ||
      ![1, 2, 3].includes(kematangan)
    ) {
      return res.status(400).json({
        success: false,
        message: "Data sensor tidak valid",
      });
    }

    await db.query(
      `
      UPDATE tb_data SET
        ph = ?,
        gas = ?,
        suhu = ?,
        kelembaban = ?,
        kematangan = ?
      WHERE id = 1
      `,
      [ph, gas, suhu, kelembaban, kematangan]
    );

    res.json({
      success: true,
      message: "Data sensor berhasil disimpan",
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Gagal menyimpan data sensor",
    });
  }
};

module.exports = {
  getRPM,
  updateRPM,
  getData,
  updateData,
};