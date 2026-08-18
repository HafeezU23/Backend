const mongoose = require("mongoose");

const SubscriptionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true,
    },
    isPremium: {
      type: Boolean,
      default: false,
    },
    generationsUsed: {
      type: Number,
      default: 0,
    },
    paymentStatus: {
      type: String,
      enum: ["free", "pending", "completed", "failed", "expired"],
      default: "free",
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    stripeCustomerId: {
      type: String,
      default: null,
    },
    stripeSessionId: {
      type: String,
      default: null,
    },
    stripeSubscriptionId: {
      type: String,
      default: null,
    },
    amountPaid: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

const subscriptionModel = mongoose.model("subscription", SubscriptionSchema);

module.exports = subscriptionModel;
 