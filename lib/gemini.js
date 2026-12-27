import { GoogleGenerativeAI } from "@google/generative-ai";

// Tried in order. The last entry drops the thinking setting in case it is refused.
const ATTEMPTS = [
  { model: "gemini-3.6-flash", thinkingLevel: "minimal" },
  { model: "gemini-3.5-flash-lite", thinkingLevel: "minimal" },
  { model: "gemini-3.6-flash" },
];

export class GeminiError extends Error {}

const keyProblem = (error) =>
  error?.status === 401 ||
  error?.status === 403 ||
  /api[ _]key/i.test(error?.message ?? "");

// A message that says what is wrong without exposing request details.
function explain(error) {
  if (keyProblem(error)) return "Gemini rejected the API key. Check GEMINI_API_KEY in Vercel.";
  if (error?.status === 429) return "Gemini usage limit reached. Try again later.";
  if (/location is not supported/i.test(error?.message ?? ""))
    return "Gemini is not available from the server's region.";
  if (error?.status) return `Gemini request failed (error ${error.status}). Please try again.`;
  return "Gemini took too long or could not be reached. Please try again.";
}

export async function askGemini(parts) {
  if (!process.env.GEMINI_API_KEY) {
    throw new GeminiError("GEMINI_API_KEY is not set in Vercel.");
  }
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  let failure;

  for (const { model, thinkingLevel } of ATTEMPTS) {
    try {
      const generationConfig = { responseMimeType: "application/json" };
      if (thinkingLevel) generationConfig.thinkingConfig = { thinkingLevel };
      const result = await genAI
        .getGenerativeModel({ model, generationConfig }, { timeout: 18000 })
        .generateContent(parts);
      return result.response.text().replace(/```(?:json)?\n?/g, "").trim();
    } catch (error) {
      console.error(`Gemini ${model} failed:`, error);
      failure = error;
      if (keyProblem(error)) break;
    }
  }
  throw new GeminiError(explain(failure));
}
