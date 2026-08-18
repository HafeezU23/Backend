const mongoose = require("mongoose");

const blacklistedTokenSchema = new mongoose.Schema(
  {
    token: {
      type: String,
      required: [true, "token should be added in blacklist after creation"],
    },
  },
  {
    timestamps: true,
  },
);

blacklistedTokenSchema.index({ createdAt: 1 }, { expireAfterSeconds: 900 });

const BlacklistModel = mongoose.model("blacklist", blacklistedTokenSchema);

module.exports = BlacklistModel;
