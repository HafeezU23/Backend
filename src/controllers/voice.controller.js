const elevanlabsService = require("../services/elevenlabs.service");
const { uploadAudioToR2 } = require("../services/storage.service");
const VoiceModel = require("../models/voice.model");

async function getVoicesController(req, res) {
  try {
    const voices = await elevanlabsService.getVoicesService();
    return res.status(200).json({
      success: true,
      message: "Voice fetched successfully",
      voices,
    });
  } catch (error) {
    return res.status(500).json({
      message: `Error: ${error.message}`,
    });
  }
}

async function generateAudioController(req, res) {
  try {
    const userId = req.user?.id;
    const scriptDoc = req.script; // Attached by checkVoiceLimit middleware
    const { options } = req.body;
    let audioBuffer;
    const category = scriptDoc.category;
    const generatedScript = scriptDoc.generatedScript;
    // 1. Generate Audio based on Script Category & Options
    if (category === "voiceover") {
      const { voiceId, speed, stability, similarityBoost } = options || {};
      audioBuffer = await elevanlabsService.generateSingleVoiceOverService({
        text:
          typeof generatedScript === "string"
            ? generatedScript
            : JSON.stringify(generatedScript),
        voiceId: voiceId || "21m00Tcm4TlvDq8ikWAM",
        speed,
        stability,
        similarityBoost,
      });
    } else if (category === "podcast") {
      const { speakerVoiceMap, defaultVoiceId } = options || {};
      audioBuffer = await elevanlabsService.generatePodcastService({
        scriptSegments: generatedScript,
        speakerVoiceMap,
        defaultVoiceId,
      });
    } else if (category === "sfx") {
      const { durationSeconds, promptInfluence } = options || {};
      audioBuffer = await elevanlabsService.generateSFXService({
        textPrompt:
          typeof generatedScript === "string"
            ? generatedScript
            : JSON.stringify(generatedScript),
        durationSeconds,
        promptInfluence,
      });
    } else if (category === "music") {
      // 👇 Add this Music block
      const { durationSeconds, promptInfluence } = options || {};
      audioBuffer = await elevanlabsService.generateMusicService({
        textPrompt:
          typeof generatedScript === "string"
            ? generatedScript
            : JSON.stringify(generatedScript),
        durationSeconds: durationSeconds || 15,
        promptInfluence: promptInfluence || 0.5,
      });
    } else if (category === "sfx") {
      const { durationSeconds, promptInfluence } = options || {};
      audioBuffer = await elevanlabsService.generateSFXService({
        text:
          typeof generatedScript === "string"
            ? generatedScript
            : JSON.stringify(generatedScript),
        durationSeconds,
        promptInfluence,
      });
    } else if (category === "music") {
      const { durationSeconds, promptInfluence } = options || {};
      audioBuffer = await elevanlabsService.generateMusicService({
        textPrompt:
          typeof generatedScript === "string"
            ? generatedScript
            : JSON.stringify(generatedScript),
        durationSeconds: durationSeconds || 15,
        promptInfluence: promptInfluence || 0.5,
      });
    } else {
      return res.status(400).json({
        message: `Category '${category}' is not supported for voice generation.`,
      });
    }
    // 2. Upload generated audio to Cloudflare R2
    const fileName = `audio-${scriptDoc._id}-${Date.now()}.mp3`;
    const audioUrl = await uploadAudioToR2(audioBuffer, fileName);
    // 3. Save Voice Metadata
    const newVoice = await VoiceModel.create({
      userId,
      scriptId: scriptDoc._id,
      audioUrl,
      generationOptions: options || {},
    });
    // 4. Link Voice ID to Script document
    scriptDoc.voiceId = newVoice._id;
    await scriptDoc.save();
    return res.status(200).json({
      message: "Audio generated and saved successfully",
      voice: newVoice,
      audioUrl,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ message: `Error generating audio: ${error.message}` });
  }
}

module.exports = { getVoicesController, generateAudioController };
