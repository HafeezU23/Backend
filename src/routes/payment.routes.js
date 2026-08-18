const express = require("express");
const paymentRouter = express.Router();
const authMiddleware = require("../middlewares/auth.middleware");

const { createCheckoutSession } = require("../controllers/payment.controller");
const { verifyPaymentSession } = require("../controllers/payment.controller");

paymentRouter.post(
  "/create-checkout-session",
  authMiddleware,
  createCheckoutSession,
);
paymentRouter.post(
  "/verify-payment-session",
  authMiddleware,
  verifyPaymentSession,
);

module.exports = paymentRouter;
