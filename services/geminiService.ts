import { GoogleGenAI, Type } from "@google/genai";
import { CameraAnalysisResult } from "../types";

const processEnvApiKey = process.env.API_KEY;

const getAiClient = () => {
  if (!processEnvApiKey) {
    throw new Error("API_KEY is not set. Please add GEMINI_API_KEY to your .env.local file.");
  }
  return new GoogleGenAI({ apiKey: processEnvApiKey });
};

export const analyzeParkingImage = async (base64Image: string): Promise<CameraAnalysisResult> => {
  try {
    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Image,
            },
          },
          {
            text: "Analyze this image of a parking spot. Determine if it is occupied by a vehicle or empty. Provide a confidence score between 0 and 1. Return JSON.",
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isOccupied: { type: Type.BOOLEAN, description: "True if a car is present, false if empty." },
            confidence: { type: Type.NUMBER, description: "Confidence score from 0.0 to 1.0." },
            details: { type: Type.STRING, description: "Short description of what is seen (e.g., 'Red sedan parked', 'Empty concrete spot')." },
          },
          required: ["isOccupied", "confidence", "details"],
        },
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from Gemini.");

    return JSON.parse(text) as CameraAnalysisResult;

  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    throw new Error("Failed to analyze image with AI.");
  }
};