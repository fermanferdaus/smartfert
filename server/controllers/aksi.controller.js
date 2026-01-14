const { db } = require("../config/db");

const getAksi = async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM tb_aksi WHERE id = 1");
    res.json(rows[0] || {});
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil data aksi",
    });
  }
};

const updateButtonStart = async (req, res) => {
  try {
    const { button_start } = req.body;

    if (button_start !== 0 && button_start !== 1) {
      return res.status(400).json({
        success: false,
        message: "button_start harus 0 atau 1",
      });
    }

    await db.query("UPDATE tb_aksi SET button_start=? WHERE id=1", [
      button_start,
    ]);

    res.json({ success: true, button_start });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Gagal update button",
    });
  }
};

const updateStatusPencacah = async (req, res) => {
  try {
    const { status_pencacah } = req.body;

    if (status_pencacah !== 0 && status_pencacah !== 1) {
      return res.status(400).json({
        success: false,
        message: "status_pencacah harus 0 atau 1",
      });
    }

    await db.query("UPDATE tb_aksi SET status_pencacah=? WHERE id=1", [
      status_pencacah,
    ]);

    res.json({ success: true, status_pencacah });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Gagal update status pencacah",
    });
  }
};

const updateStatusLoadcell = async (req, res) => {
  try {
    const { status_loadcell } = req.body;

    if (status_loadcell !== 0 && status_loadcell !== 1) {
      return res.status(400).json({
        success: false,
        message: "status_loadcell harus 0 atau 1",
      });
    }

    await db.query("UPDATE tb_aksi SET status_loadcell=? WHERE id=1", [
      status_loadcell,
    ]);

    res.json({ success: true, status_loadcell });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Gagal update status loadcell",
    });
  }
};

const consumeButtonStart = async (req, res) => {
  try {
    await db.query("UPDATE tb_aksi SET button_start = 0 WHERE id = 1");
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false });
  }
};

module.exports = {
  getAksi,
  updateButtonStart,
  updateStatusPencacah,
  updateStatusLoadcell,
  consumeButtonStart,
};
