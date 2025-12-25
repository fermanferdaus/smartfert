const { db } = require("../config/db");

const insertBerat = async (req, res) => {
  try {
    const { berat } = req.body;

    // VALIDASI
    if (berat === undefined || isNaN(berat)) {
      return res.status(400).json({
        success: false,
        message: "Data berat tidak valid",
      });
    }

    await db.query(
      "INSERT INTO tb_loadcell (berat) VALUES (?)",
      [berat]
    );

    res.json({
      success: true,
      berat: Number(berat),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Gagal menyimpan data berat",
    });
  }
};

const getToday = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        berat,
        DATE_FORMAT(tanggal, '%H:%i') AS jam,
        DATE(tanggal) AS tanggal
      FROM tb_loadcell
      WHERE DATE(tanggal) = CURDATE()
      ORDER BY tanggal ASC
    `);

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Gagal mengambil data hari ini",
    });
  }
};

const getTotalMonth = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT IFNULL(SUM(berat),0) AS total
      FROM tb_loadcell
      WHERE MONTH(tanggal) = MONTH(CURDATE())
        AND YEAR(tanggal) = YEAR(CURDATE())
    `);

    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Gagal mengambil total bulan",
    });
  }
};

const getRange = async (req, res) => {
  try {
    const { start, end } = req.query;

    if (!start || !end) {
      return res.status(400).json({
        message: "Tanggal awal dan akhir wajib diisi",
      });
    }

    const [rows] = await db.query(
      `
      SELECT 
        berat,
        DATE_FORMAT(tanggal,'%H:%i') AS jam,
        DATE(tanggal) AS tanggal
      FROM tb_loadcell
      WHERE DATE(tanggal) BETWEEN ? AND ?
      ORDER BY tanggal ASC
      `,
      [start, end]
    );

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Gagal mengambil data range",
    });
  }
};

const getLastWeight = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        berat
      FROM tb_loadcell
      ORDER BY id DESC
      LIMIT 1
    `);

    res.json(rows[0] || { berat: 0 });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Gagal mengambil berat terakhir",
    });
  }
};

module.exports = {
  insertBerat,
  getToday,
  getTotalMonth,
  getRange,
  getLastWeight,
};
