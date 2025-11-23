import { GoogleGenAI, Modality, Type } from "@google/genai";
import { Dialect, DifficultyLevel, ScriptResponse, VoiceCharacter, VOICE_NAME_MAP } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Generates the text script and comprehension questions.
 */
export const generateScript = async (
  level: DifficultyLevel,
  dialect: Dialect,
  topic: string
): Promise<ScriptResponse> => {
  const prompt = `
    Create an English listening comprehension script for a student at level ${level}.
    The dialect/vocabulary should strictly be ${dialect}.
    The topic is: "${topic}".
    The script should be approximately 150-200 words long.
    
    Also provide 3 multiple choice comprehension questions based on the text.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          content: { type: Type.STRING, description: "The main text of the speech/story." },
          comprehensionQuestions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { 
                  type: Type.ARRAY, 
                  items: { type: Type.STRING },
                  description: "Array of 4 possible answers"
                },
                correctAnswer: { 
                  type: Type.INTEGER,
                  description: "The zero-based index of the correct option" 
                }
              },
              required: ["question", "options", "correctAnswer"]
            }
          }
        },
        required: ["title", "content", "comprehensionQuestions"]
      }
    }
  });

  if (!response.text) {
    throw new Error("Failed to generate script text.");
  }

  return JSON.parse(response.text) as ScriptResponse;
};

/**
 * Helper to add a WAV header to the raw PCM data returned by Gemini.
 * Gemini TTS returns raw PCM (16-bit signed, 24kHz, mono).
 */
const addWavHeader = (samples: Uint8Array, sampleRate: number = 24000, numChannels: number = 1, bitDepth: number = 16): ArrayBuffer => {
  const buffer = new ArrayBuffer(44 + samples.length);
  const view = new DataView(buffer);

  const writeString = (offset: number, string: string) => {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  };

  /* RIFF identifier */
  writeString(0, 'RIFF');
  /* RIFF chunk length */
  view.setUint32(4, 36 + samples.length, true);
  /* RIFF type */
  writeString(8, 'WAVE');
  /* format chunk identifier */
  writeString(12, 'fmt ');
  /* format chunk length */
  view.setUint32(16, 16, true);
  /* sample format (1 = PCM) */
  view.setUint16(20, 1, true);
  /* channel count */
  view.setUint16(22, numChannels, true);
  /* sample rate */
  view.setUint32(24, sampleRate, true);
  /* byte rate (sample rate * block align) */
  view.setUint32(28, sampleRate * numChannels * (bitDepth / 8), true);
  /* block align (channel count * bytes per sample) */
  view.setUint16(32, numChannels * (bitDepth / 8), true);
  /* bits per sample */
  view.setUint16(34, bitDepth, true);
  /* data chunk identifier */
  writeString(36, 'data');
  /* data chunk length */
  view.setUint32(40, samples.length, true);

  // Write the PCM samples
  new Uint8Array(buffer, 44).set(samples);

  return buffer;
};

/**
 * Converts text to speech using the specified voice.
 */
export const generateAudio = async (text: string, voice: VoiceCharacter): Promise<string> => {
  const apiVoiceName = VOICE_NAME_MAP[voice];

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: apiVoiceName },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

  if (!base64Audio) {
    throw new Error("No audio data received from API");
  }

  // Convert Base64 to Uint8Array
  const binaryString = atob(base64Audio);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  // Add WAV header
  const wavBuffer = addWavHeader(bytes, 24000, 1, 16);

  const blob = new Blob([wavBuffer], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
};