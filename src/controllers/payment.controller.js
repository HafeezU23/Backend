const stripe = require("../config/stripe");
const SubscriptionModel = require("../models/subscription.model");

const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

/**
 * Creates Recurring Monthly Stripe Checkout Session
 */
async function createCheckoutSession(req, res) {
  try {
    const userId = req.user?.id;

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "subscription", // <--- Recurring Monthly Subscription
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: "LexiSound Pro Monthly",
              description:
                "Unlimited AI Script, Voice, SFX & Music Generations",
            },
            unit_amount: 999, // $9.99 / month in cents
            recurring: {
              interval: "month", // <--- Billed monthly
            },
          },
          quantity: 1,
        },
      ],
      client_reference_id: userId,
      metadata: {
        userId: userId,
      },
      success_url: `${CLIENT_URL}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${CLIENT_URL}/pricing?canceled=true`,
    });

    return res.status(200).json({
      success: true,
      url: session.url,
      sessionId: session.id,
    });
  } catch (error) {
    return res.status(500).json({
      message: `Error creating checkout session: ${error.message}`,
    });
  }
}

/**
 * Verify Session, Activate Plan & Set 1-Month Expiry Date
 */
async function verifyPaymentSession(req, res) {
  try {
    const { sessionId } = req.body;
    const userId = req.user?.id;

    if (!sessionId) {
      return res.status(400).json({ message: "sessionId is required" });
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status === "paid" || session.status === "complete") {
      let userSubscription = await SubscriptionModel.findOne({ userId });

      if (!userSubscription) {
        userSubscription = new SubscriptionModel({ userId });
      }

      // Calculate 1 month expiration date (30 days from now)
      const oneMonthFromNow = new Date();
      oneMonthFromNow.setDate(oneMonthFromNow.getDate() + 30);

      userSubscription.isPremium = true;
      userSubscription.paymentStatus = "completed";
      userSubscription.stripeSessionId = session.id;
      userSubscription.stripeSubscriptionId = session.subscription || null;
      userSubscription.stripeCustomerId = session.customer || null;
      userSubscription.amountPaid = (session.amount_total || 999) / 100;
      userSubscription.expiresAt = oneMonthFromNow; // <--- Set expiration date
      await userSubscription.save();

      return res.status(200).json({
        success: true,
        message: "Monthly subscription activated successfully!",
        subscription: userSubscription,
      });
    } else {
      return res.status(400).json({
        success: false,
        message: "Payment has not been completed.",
      });
    }
  } catch (error) {
    return res.status(500).json({
      message: `Verification error: ${error.message}`,
    });
  }
}

module.exports = {
  createCheckoutSession,
  verifyPaymentSession,
};
