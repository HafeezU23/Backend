const elevanlabs = require("../config/elevanlabs");

async function getVoicesService() {
  try {
    const response = await elevanlabs.voices.search();

    return response.voices.map((voice) => ({
      voiceId: voice.voice_id,
      name: voice.name,
      category: voice.category,
      age: voice.labels?.age || null,
      gender: voice.labels?.gender || null,
      accent: voice.labels?.accent || null,
      previewUrl: voice.preview_url || null,
      description: voice.description || null,
    }));
  } catch (error) {
    throw new Error(`Failed to fetch voices from ElevenLabs: ${error.message}`);
  }
}

async function generateSingleVoiceOverService({
  text,
  voiceId = "21m00Tcm4TlvDq8ikWAM",
  modelId = "eleven_multilingual_v2",
  speed = 1.0,
  stability = 0.5,
  similarityBoost = 0.75,
}) {
  try {
    const audioStream = await elevanlabs.textToSpeech.convert(voiceId, {
      text: text,
      model_id: modelId,
      voice_settings: {
        stability: Number(stability) || 0.5,
        similarity_boost: Number(similarityBoost) || 0.75,
        speed: Number(speed) || 1.0,
      },
    });

    const chunks = [];
    for await (const chunk of audioStream) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  } catch (error) {
    throw new Error(`Failed to generate voiceover: ${error.message}`);
  }
}

async function generateSFXService({
  text,
  durationSeconds = 5,
  promptInfluence = 0.3,
}) {
  try {
    // Fixed: 'elevanlabs' lowercase matching your import
    const audioStream = await elevanlabs.textToSoundEffects.convert({
      text: text,
      duration_seconds: Number(durationSeconds) || 5,
      prompt_influence: Number(promptInfluence) || 0.3,
    });

    const chunks = [];
    for await (const chunk of audioStream) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  } catch (error) {
    throw new Error(`Failed to generate SFX: ${error.message}`);
  }
}

async function generatePodcastService({
  scriptSegments,
  speakerVoiceMap = {},
  defaultVoiceId = "21m00Tcm4TlvDq8ikWAM",
  modelId = "eleven_multilingual_v2",
}) {
  try {
    const audioBuffers = [];
    const segments =
      typeof scriptSegments === "string"
        ? JSON.parse(scriptSegments)
        : scriptSegments;

    for (const item of segments) {
      // Fixed: Avoided variable shadowing with defaultVoiceId
      const targetVoiceId = speakerVoiceMap[item.speaker] || defaultVoiceId;

      const audioStream = await elevanlabs.textToSpeech.convert(targetVoiceId, {
        text: item.text,
        model_id: modelId,
      });

      const chunks = [];
      for await (const chunk of audioStream) {
        chunks.push(chunk);
      }
      audioBuffers.push(Buffer.concat(chunks));
    }

    return Buffer.concat(audioBuffers);
  } catch (error) {
    throw new Error(`Failed to generate podcast audio: ${error.message}`);
  }
}

async function generateMusicService({
  textPrompt,
  durationSeconds = 15, // Default 15s (supports up to 22s)
  promptInfluence = 0.5,
}) {
  try {
    const audioStream = await elevanlabs.textToSoundEffects.convert({
      text: textPrompt,
      duration_seconds: Math.min(Number(durationSeconds) || 15, 22),
      prompt_influence: Number(promptInfluence) || 0.5,
    });
    const chunks = [];
    for await (const chunk of audioStream) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  } catch (error) {
    throw new Error(`Failed to generate music: ${error.message}`);
  }
}

module.exports = {
  getVoicesService,
  generateSingleVoiceOverService,
  generateSFXService,
  generatePodcastService,
  generateMusicService,
};
