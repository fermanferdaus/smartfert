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

    await db.query(
      "UPDATE tb_data SET rpm=? WHERE id=1",
      [rpm]
    );

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Gagal update RPM",
    });
  }
};

module.exports = {
  getRPM,
  updateRPM,
};
