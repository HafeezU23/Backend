const script = require("../services/gemini.service");
const ScriptModel = require("../models/script.model");
const SubscriptionModel = require("../models/subscription.model");

async function ScriptGenerationController(req, res) {
  try {
    const userId = req.user?.id;
    const { prompt, maxTokens, category } = req.body;

    if (!prompt || !maxTokens) {
      return res.status(400).json({ message: "prompt is required" });
    }

    const scriptText = await script(prompt, category, maxTokens);

    const newScript = await ScriptModel.create({
      userId: userId,
      prompt: prompt,
      category: category,
      generatedScript: scriptText,
      maxTokensRequested: maxTokens,
    });

    req.subscription.generationsUsed += 1;
    await req.subscription.save();

    return res.status(200).json({
      message: "Your Script is generated and ready to use",
      scriptId: newScript._id,
      script: newScript.generatedScript,
    });
  } catch (error) {
    return res.status(500).json({
      message: `Error: ${error.message}`,
    });
  }
}

module.exports = { ScriptGenerationController };
