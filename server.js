
const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get("/", (req, res) => {
  res.send("PEARL AI is running successfully!");
});

app.get("/health", (req, res) => {
  res.json({
    status: "online",
    assistant: "PEARL AI"
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`PEARL AI running on port ${PORT}`);
});
