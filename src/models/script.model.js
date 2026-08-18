const mongoose = require("mongoose");

const scriptSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true,
    },
    prompt: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      enum: ["podcast", "voiceover", "music", "sfx"],
      required: true,
    },
    generatedScript: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    maxTokensRequested: {
      type: Number,
      required: true,
    },
    voiceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "voice",
      default: null,
    },
  },
  { timestamps: true },
);

const ScriptModel = mongoose.model("script", scriptSchema);
module.exports = ScriptModel;
