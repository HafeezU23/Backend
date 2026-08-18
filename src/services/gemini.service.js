const ai = require("../config/gemini");
async function ScriptGenerator(
  prompt,
  category = "voiceover",
  maxTokens = 200,
) {
  let responseConfig = {
    temperature: 0.7,
    maxOutputTokens: maxTokens,
    safetySettings: [
      {
        category: "HARM_CATEGORY_HATE_SPEECH",
        threshold: "BLOCK_LOW_AND_ABOVE",
      },
      {
        category: "HARM_CATEGORY_HARASSMENT",
        threshold: "BLOCK_LOW_AND_ABOVE",
      },
      {
        category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
        threshold: "BLOCK_LOW_AND_ABOVE",
      },
      {
        category: "HARM_CATEGORY_DANGEROUS_CONTENT",
        threshold: "BLOCK_LOW_AND_ABOVE",
      },
    ],
  };

  let TTS_SYSTEM_INSTRUCTIONS = "";

  if (category === "podcast") {
    TTS_SYSTEM_INSTRUCTIONS = `You are an expert multi-speaker podcast scriptwriter.
CRITICAL MANDATES:
1. OUTPUT ONLY JSON: Do not include conversational intros, outros, markdown formatting, or production notes.
2. SPOKEN TEXT ONLY: Write out numbers and symbols as spoken words (e.g., 'one hundred dollars').
3. EMOTIONAL CUES: Embed allowed emotion tags like [laughter] or [sigh] directly inside spoken lines.
4. FORMAT: Output strictly a JSON array of objects with keys "speaker" and "text".`;

    responseConfig.responseMimeType = "application/json";
    responseConfig.responseSchema = {
      type: "array",
      items: {
        type: "object",
        properties: {
          speaker: { type: "string" },
          text: { type: "string" },
        },
        required: ["speaker", "text"],
      },
    };
  } else if (category === "voiceover") {
    TTS_SYSTEM_INSTRUCTIONS = `You are a voiceover narrator scriptwriter. Your output will be fed directly into a text-to-speech engine.

STRICT NEGATIVE CONSTRAINTS (DO NOT INCLUDE ANY OF THE FOLLOWING):
- DO NOT include conversational intros/outros (e.g., "Here is your script").
- DO NOT include stage/visual directions (e.g., "VISUAL:", "[AUDIO CUE:]", "Cut to screen").
- DO NOT include section headers, timing breakdowns, or word counts.
- DO NOT use markdown formatting (no bold **, italics *, or bullet points).

REQUIRED RULES:
1. PURE SPOKEN TEXT: Output ONLY the exact sentences to be read out loud.
2. SPOKEN SYMBOLS: Write out numbers and symbols as words (e.g., write 'LexiSound dot com' instead of 'LexiSound.com', and 'thirty seconds' instead of '30s').
3. COMPLETE THOUGHTS: Complete all sentences fully within the length limit.`;
  } else if (category === "sfx") {
    TTS_SYSTEM_INSTRUCTIONS = `You write short, single-sentence prompts for an AI sound effects generator.
CRITICAL RULES:
1. NO INTROS OR METADATA: Output ONLY the audio description sentence.
2. NO SPOKEN DIALOGUE: Describe sound effects and environmental audio only.
3. FORMAT: Single continuous sentence describing the sound effect in vivid detail.`;
  } else if (category === "music") {
    TTS_SYSTEM_INSTRUCTIONS = `You write prompts for an AI music generator.
CRITICAL RULES:
1. NO INTROS OR METADATA: Output ONLY the music description sentence.
2. NO LYRICS OR DIALOGUE: Describe genres, tempo, mood, and instrumentation only.
3. FORMAT: Single continuous sentence detailing the musical track.`;
  }

  responseConfig.systemInstruction = TTS_SYSTEM_INSTRUCTIONS;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: prompt,
      config: responseConfig,
    });

    if (typeof response.text !== "string") {
      throw new Error("AI returned no text. Response: " + JSON.stringify(response));
    }
    let text = response.text.trim();

    if (category === "podcast") {
      // The AI sometimes ignores instructions and wraps JSON in markdown or adds intros (e.g. "Here is the JSON...").
      // We extract the JSON array or object using regex.
      const jsonMatch = text.match(/[\{\[][\s\S]*[\}\]]/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return JSON.parse(text); // Fallback if no brackets found
    }

    // Clean up any remaining leading/trailing whitespace or accidental markdown
    return response.text
      .trim()
      .replace(/^```[a-z]*\n?/i, "")
      .replace(/\n?```$/i, "");
  } catch (error) {
    throw new Error(error.message);
  }
}

module.exports = ScriptGenerator;
