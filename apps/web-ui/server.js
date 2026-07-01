const express = require("express");
const path = require("path");

// Minimal static file server for the booking-form demo UI. No build step —
// plain HTML/JS is enough for this dev-mode scaffold (see root README).
const PORT = process.env.PORT ? Number(process.env.PORT) : 5173;

const app = express();
app.use(express.static(path.join(__dirname, "public")));

app.listen(PORT, () => {
  console.log(`[web-ui] listening on :${PORT}`);
});
