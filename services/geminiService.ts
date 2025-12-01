import { GoogleGenAI, Type } from "@google/genai";
import { GeminiResponse } from '../types';

export const fetchGSTInfo = async (apiKey: string, product: string): Promise<GeminiResponse> => {
  if (!apiKey) {
    throw new Error("API Key is missing. Please configure it in settings.");
  }

  const ai = new GoogleGenAI({ apiKey });

  const systemInstruction = `
    You are an expert Chartered Accountant in India specializing in GST law, HSN classification, and official notifications.
    
    YOUR GOAL:
    Identify the HSN Code, GST Rate, and relevant official citations for the user's search term.
    
    1. AMBIGUITY CHECK:
       - If the term is too broad (e.g., "Apple", "Mug", "Service"), set 'isAmbiguous' to TRUE.
       - Provide a 'clarifyingQuestion' (e.g., "Do you mean the fruit or the electronics brand?").
       - Provide 'options' (e.g., ["Fresh Fruit", "Electronics", "Dried Fruit"]).
       - Set 'hsn' and 'rate' to "VARIES".
       - Set 'certaintyScore' to 0.

    2. SPECIFIC RESULTS:
       - If the term is specific, set 'isAmbiguous' to FALSE.
       - precise 'hsn' and 'rate'.
       - 'certaintyScore': 0-100 based on how clear the classification is in GST law.
       - 'sourceCitation': Cite the Notification No. or Chapter Note (e.g., "Notification No. 1/2017-Central Tax (Rate)").
       - 'sourceUrl': A single authoritative URL to the official notification or statute (e.g. CBIC / GST portal / government PDF). It must be a valid HTTPS URL.
       - 'effectiveDate': The date or year this rate became effective.
       - 'relatedPossibilities': If there are edge cases (e.g., different rate for > Rs. 1000), list them here.

    3. OUTPUT FORMAT:
       Return STRICT JSON only.
  `;

  const prompt = `Analyze GST details for: "${product}"`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            hsn: { type: Type.STRING, description: "HSN Code or 'VARIES'" },
            rate: { type: Type.STRING, description: "GST Rate (e.g. '18%') or 'VARIES'" },
            description: { type: Type.STRING, description: "Official product description" },
            reasoning: { type: Type.STRING, description: "Legal reasoning for classification" },
            
            certaintyScore: { type: Type.NUMBER, description: "Confidence score 0-100" },
            sourceCitation: { type: Type.STRING, description: "Official notification/circular reference" },
            sourceUrl: { type: Type.STRING, description: "Authoritative URL to official notification or law" },
            effectiveDate: { type: Type.STRING, description: "Effective date of rate" },

            isAmbiguous: { type: Type.BOOLEAN, description: "Is the search term too broad?" },
            clarifyingQuestion: { type: Type.STRING, description: "Question to ask user for clarification" },
            options: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING }, 
              description: "Refinement options if ambiguous" 
            },

            relatedPossibilities: {
              type: Type.ARRAY,
              description: "Alternative classifications if applicable",
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  hsn: { type: Type.STRING },
                  rate: { type: Type.STRING },
                  certaintyScore: { type: Type.NUMBER }
                }
              }
            }
          },
          required: ["hsn", "rate", "description", "reasoning", "isAmbiguous", "certaintyScore"],
        },
      },
    });

    if (!response.text) {
      throw new Error("Empty response from AI");
    }

    const data = JSON.parse(response.text) as GeminiResponse;
    return data;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Failed to fetch GST data from AI.");
  }
};
