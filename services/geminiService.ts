import { GoogleGenAI, Type } from "@google/genai";
import { EmailAnalysis } from "../types";

// Helper to get AI instance
const getAi = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) throw new Error("API Key not found");
  return new GoogleGenAI({ apiKey });
};

export const analyzeEmailContent = async (emailBody: string): Promise<EmailAnalysis> => {
  const ai = getAi();
  
  const prompt = `
    Analyze the following email content from a job application context.
    1. Determine if it is a rejection email.
    2. Identify the language of the email (e.g., "English", "German", "French").
    3. Extract the company name and job role if available.
    4. Extract the specific sender name or signing team (e.g., "Jane Smith", "The HR Team") to address them in a reply.
    5. Determine the sentiment tone.
    
    Email Body:
    """
    ${emailBody}
    """
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isRejection: { type: Type.BOOLEAN },
            language: { type: Type.STRING },
            companyName: { type: Type.STRING },
            jobRole: { type: Type.STRING },
            senderName: { type: Type.STRING, description: "The name of the person or team to address in a reply." },
            sentiment: { type: Type.STRING, enum: ['polite', 'cold', 'encouraging', 'neutral'] },
            reasoning: { type: Type.STRING, description: "Brief explanation of why this is considered a rejection" }
          },
          required: ["isRejection", "language", "sentiment", "senderName"]
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as EmailAnalysis;
    }
    throw new Error("No response text");
  } catch (error) {
    console.error("Analysis failed", error);
    // Fallback for demo if API fails or quota exceeded
    return {
      isRejection: false,
      language: "Unknown",
      companyName: "Unknown",
      jobRole: "Unknown",
      senderName: "Hiring Manager",
      sentiment: "neutral",
      reasoning: "Analysis failed due to API error."
    };
  }
};

export const generateFeedbackDraft = async (
  analysis: EmailAnalysis, 
  originalBody: string,
  userName: string
): Promise<string> => {
  const ai = getAi();

  const prompt = `
    You are a professional career coach assisting ${userName}.
    
    Context:
    - ${userName} received a job rejection email.
    - Company: ${analysis.companyName}
    - Role: ${analysis.jobRole}
    - Sender/Sign-off: ${analysis.senderName}
    - Language: ${analysis.language}
    
    Task:
    Write a high-quality, professional, and resilient feedback request email.
    
    Guidelines:
    1. Language: MUST be in ${analysis.language}.
    2. Salutation: Address ${analysis.senderName} appropriately (e.g., "Dear ${analysis.senderName}" or culturally equivalent).
    3. Opening: Thank them for their time and the update regarding the ${analysis.jobRole} application.
    4. Core: Express disappointment but acceptance. Then, politely ask for brief feedback on 1-2 specific areas of improvement regarding the application or interview to help ${userName} grow professionally.
    5. Closing: Reiterate interest in ${analysis.companyName} and keeping the door open for future opportunities.
    6. Sign-off: Use "Best regards," (or equivalent) followed by ${userName}.
    
    Keep it concise (approx. 100-150 words).
    
    Original Email Context:
    ${originalBody.substring(0, 500)}...
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text || "Could not generate draft.";
  } catch (error) {
    return "Error generating draft. Please check your API key.";
  }
};