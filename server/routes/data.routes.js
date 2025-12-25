const express = require("express");

const {
  getRPM,
  updateRPM,
} = require("../controllers/data.controller");

const router = express.Router();

router.get("/rpm", getRPM);
router.post("/rpm", updateRPM);

module.exports = router;
