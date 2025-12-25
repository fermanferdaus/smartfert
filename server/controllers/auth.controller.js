const { db } = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    // VALIDASI INPUT
    if (!username || !password) {
      return res.status(400).json({
        message: "Username dan password wajib diisi",
      });
    }

    // CEK USERNAME
    const [rows] = await db.query(
      "SELECT id, username, password_hash FROM tb_user WHERE username=? LIMIT 1",
      [username]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        field: "username",
        message: "Username tidak terdaftar",
      });
    }
    const user = rows[0];

    // CEK PASSWORD
    const match = await bcrypt.compare(password, user.password_hash);

    if (!match) {
      return res.status(401).json({
        field: "password",
        message: "Password salah",
      });
    }

    // BUAT TOKEN
    const token = jwt.sign(
      { id: user.id, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES || "7d" }
    );

    return res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
      },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      message: "Terjadi kesalahan server",
    });
  }
};

module.exports = { login };
