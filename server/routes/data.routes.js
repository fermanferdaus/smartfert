const express = require("express");

const {
  getRPM,
  updateRPM,
  getData,
  updateData,
} = require("../controllers/data.controller");

const router = express.Router();

router.get("/rpm", getRPM);
router.post("/rpm", updateRPM);
router.get("/", getData);
router.post("/", updateData);

module.exports = router;
