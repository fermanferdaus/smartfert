const express = require("express");
const {
  getAksi,
  updateButtonStart,
  updateStatusPencacah,
  updateStatusLoadcell,
  consumeButtonStart,
} = require("../controllers/aksi.controller");

const router = express.Router();

router.get("/", getAksi);
router.post("/button", updateButtonStart);
router.post("/consume", consumeButtonStart);
router.post("/status-pencacah", updateStatusPencacah);
router.post("/status-loadcell", updateStatusLoadcell);

module.exports = router;
