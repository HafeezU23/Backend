const express = require("express");
const voiceRouter = express.Router();
const authMiddleware = require("../middlewares/auth.middleware");
const { checkVoiceLimit } = require("../middlewares/limit.middleware");
const {
  getVoicesController,
  generateAudioController,
} = require("../controllers/voice.controller");

voiceRouter.get("/get-voices", authMiddleware, getVoicesController);

voiceRouter.post(
  "/generate-audio",
  authMiddleware,
  checkVoiceLimit, // Validates scriptId ownership & limits
  generateAudioController,
);

module.exports = voiceRouter;
