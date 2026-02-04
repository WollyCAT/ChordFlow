import { GoogleGenAI, Type } from "@google/genai";

// Initialize the client. 
// Using process.env.API_KEY as strictly required by the prompt rules.
// Note: In a real frontend deployment, this key would be visible. 
// For this generated code, we assume a secure or local env.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const modelId = "gemini-3-flash-preview";

export async function getAIChordSuggestions(history: string[]): Promise<{ chord: string, explanation: string }[]> {
  const context = history.join(' -> ');
  const prompt = `Given the chord progression history: ${context}. Suggest 3 creative and musically interesting next chords. Return a JSON object with a list of chords and brief explanations.`;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            suggestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  chord: { type: Type.STRING, description: "The chord symbol (e.g. C#m7)" },
                  explanation: { type: Type.STRING, description: "Why this chord fits well musically" }
                },
                required: ["chord", "explanation"]
              }
            }
          }
        }
      }
    });

    const text = response.text;
    if (!text) return [];
    
    const data = JSON.parse(text);
    return data.suggestions || [];
  } catch (error) {
    console.error("Gemini API Error:", error);
    return [];
  }
}