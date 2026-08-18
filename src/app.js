const express = require("express");
const app = express();
const cors = require("cors");
const cookieParser = require("cookie-parser");
const authRouter = require("./routes/auth.routes");
const scriptRouter = require("./routes/script.routes");
const voiceRouter = require("./routes/voice.routes");
const paymentRouter = require("./routes/payment.routes");

const ClientURL = process.env.CLIENT_URL
  ? process.env.CLIENT_URL
  : "http://localhost:5173";

app.use(
  cors({
    origin: ClientURL,
    credentials: true,
    exposedHeaders: ["x-new-token"],
  }),
);

app.use(cookieParser());
app.use(express.json());

app.use("/api/auth/", authRouter);
app.use("/api/generation/", scriptRouter);
app.use("/api/voice", voiceRouter);
app.use("/api/payment/", paymentRouter);

module.exports = app;
