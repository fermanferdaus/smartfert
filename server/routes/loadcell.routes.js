const express = require("express");
const {
  insertBerat,
  getToday,
  getRange,
  getTotalMonth,
  getLastWeight,
} = require("../controllers/loadcell.controller");

const router = express.Router();

// ESP32 → kirim berat
router.post("/", insertBerat);

// Dashboard → ambil data
router.get("/today", getToday);
router.get("/month", getTotalMonth);
router.get("/range", getRange);
router.get("/last", getLastWeight);

module.exports = router;
