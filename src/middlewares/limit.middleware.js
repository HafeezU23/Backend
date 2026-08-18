const SubscriptionModel = require("../models/subscription.model");
const ScriptModel = require("../models/script.model");
const VoiceModel = require("../models/voice.model");

const FREE_TIER_LIMIT = 2;

/**
 * Helper: Checks if the 1-month period has passed and expires the plan
 */
const checkAndExpirePlan = async (subscription) => {
  if (subscription.isPremium && subscription.expiresAt) {
    const isExpired = new Date() > new Date(subscription.expiresAt);
    if (isExpired) {
      subscription.isPremium = false;
      subscription.paymentStatus = "expired";
      await subscription.save();
    }
  }
};

/**
 * 1. Middleware for Script Generation
 */
const checkScriptLimit = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    
    if (!userId)
      return res.status(401).json({ message: "Unauthorized access" });

    let userSubscription = await SubscriptionModel.findOne({ userId });
    if (!userSubscription) {
      userSubscription = await SubscriptionModel.create({ userId });
    }

    // 🕒 Check if month has passed and revoke premium if expired
    await checkAndExpirePlan(userSubscription);

    if (
      !userSubscription.isPremium &&
      userSubscription.generationsUsed >= FREE_TIER_LIMIT
    ) {
      return res.status(403).json({
        requiresUpgrade: true,
        message:
          userSubscription.paymentStatus === "expired"
            ? "Your monthly subscription has expired. Please renew to continue."
            : `Free tier limit of ${FREE_TIER_LIMIT} generations reached. Please upgrade to continue.`,
      });
    }

    req.subscription = userSubscription;
    next();
  } catch (error) {
    return res
      .status(500)
      .json({ message: `Limit check failed: ${error.message}` });
  }
};

/**
 * 2. Middleware for Voice Generation
 */
const checkVoiceLimit = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    const { scriptId } = req.body;

    if (!scriptId) {
      return res
        .status(400)
        .json({ message: "scriptId is required to generate voice" });
    }

    const scriptDoc = await ScriptModel.findOne({ _id: scriptId, userId });
    if (!scriptDoc) {
      return res
        .status(404)
        .json({ message: "Script not found or access denied" });
    }

    const existingVoice = await VoiceModel.findOne({ scriptId, userId });
    const userSubscription = await SubscriptionModel.findOne({ userId });

    if (userSubscription) {
      await checkAndExpirePlan(userSubscription);
    }

    if (!userSubscription?.isPremium && existingVoice) {
      return res.status(403).json({
        requiresUpgrade: true,
        message:
          userSubscription?.paymentStatus === "expired"
            ? "Your monthly subscription has expired. Please renew to continue generating."
            : "Voice has already been generated for this script. Upgrade to Premium to regenerate.",
      });
    }

    req.subscription = userSubscription;
    req.script = scriptDoc;
    next();
  } catch (error) {
    return res
      .status(500)
      .json({ message: `Limit check failed: ${error.message}` });
  }
};

module.exports = {
  checkScriptLimit,
  checkVoiceLimit,
};
