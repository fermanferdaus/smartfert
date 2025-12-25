const express = require("express");
const cors = require("cors");
require("dotenv").config();

const aksiRoutes = require("./routes/aksi.routes");
const dataRoutes = require("./routes/data.routes");
const loadcellRoutes = require("./routes/loadcell.routes");
const authRoutes = require("./routes/auth.routes");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "SmartFert API running" });
});

app.use("/api/auth", authRoutes);
app.use("/api/aksi", aksiRoutes);
app.use("/api/data", dataRoutes);
app.use("/api/loadcell", loadcellRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
