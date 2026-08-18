const mongoose = require("mongoose");

const voiceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true,
    },
    scriptId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "script",
      required: true,
    },
    audioUrl: {
      type: String,
      required: true,
    },
    generationOptions: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true },
);

const VoiceModel = mongoose.model('voice', voiceSchema);

module.exports = VoiceModel
