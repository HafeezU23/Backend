const { ElevenLabsClient } = require("@elevenlabs/elevenlabs-js");

const elevanlabs = new ElevenLabsClient({
  apiKey: process.env.ELEVENLAB_API_KEY,
});

module.exports = elevanlabs;
