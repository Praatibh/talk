"use server";

import { GoogleGenerativeAI } from "@google/generative-ai";

// Lazy-initialized Gemini client (defers API key validation to runtime)
let genAI: GoogleGenerativeAI | null = null;

function getGenAI(): GoogleGenerativeAI {
  if (!genAI) {
    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      throw new Error("GOOGLE_GENERATIVE_AI_API_KEY is not set in environment variables");
    }
    genAI = new GoogleGenerativeAI(apiKey);
  }
  return genAI;
}

export interface PatentResult {
  summary: string;
  sources: { title: string; url: string; snippet: string; type: 'patent' | 'article' | 'other' }[];
  citations: { id: string; text: string }[];
  keyData: { label: string; value: string }[];
  knowledgeGraph?: {
    nodes: { id: string; name: string; type: string }[];
    links: { source: string; target: string; label: string }[];
  };
  bibtex?: string;
  trendData?: { year: number; count: number }[];
  swot?: {
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    threats: string[];
  };
  keyPlayers?: {
    name: string;
    type: 'company' | 'person';
    patentCount: number;
    profile: string;
  }[];
  whiteSpaceAnalysis?: string;
  patentValuation?: {
    valuation: string;
    justification: string;
  };
}

// Model fallback list - try these in order
// Reference: https://ai.google.dev/gemini-api/docs/models
const MODELS = [
  "gemini-2.5-flash",       // Stable, fast, good balance
  "gemini-2.0-flash",       // Previous gen stable
  "gemini-2.5-flash-lite",  // Lightweight/cheaper
  "gemini-2.0-flash-lite",  // Previous gen lightweight
];

/**
 * Extract the first complete JSON object from text by counting balanced braces
 */
function extractFirstJsonObject(text: string): string | null {
  const startIndex = text.indexOf('{');
  if (startIndex === -1) return null;

  let depth = 0;
  let inString = false;
  let escapeNext = false;

  for (let i = startIndex; i < text.length; i++) {
    const char = text[i];

    if (escapeNext) {
      escapeNext = false;
      continue;
    }

    if (char === '\\' && inString) {
      escapeNext = true;
      continue;
    }

    if (char === '"') {
      inString = !inString;
      continue;
    }

    if (inString) continue;

    if (char === '{') {
      depth++;
    } else if (char === '}') {
      depth--;
      if (depth === 0) {
        return text.substring(startIndex, i + 1);
      }
    }
  }

  return null;
}

/**
 * Attempt to sanitize and parse JSON, handling common AI formatting issues
 */
function parseAIJson(text: string): unknown {
  const jsonStr = extractFirstJsonObject(text);
  if (!jsonStr) {
    throw new Error("No JSON object found in response");
  }

  try {
    return JSON.parse(jsonStr);
  } catch (firstError) {
    // Try to fix common issues
    let sanitized = jsonStr
      // Remove control characters except newlines and tabs
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
      // Fix unescaped newlines in strings (common AI issue)
      .replace(/(?<!\\)\\n(?!["\s,}\]])/g, '\\\\n')
      // Remove trailing commas before } or ]
      .replace(/,(\s*[}\]])/g, '$1');

    try {
      return JSON.parse(sanitized);
    } catch {
      // If sanitization didn't help, throw the original error
      throw firstError;
    }
  }
}

export async function searchPatents(
  query: string, 
  deepSearch: boolean,
  dateRange: { start: string, end: string },
  patentOffice: string
): Promise<PatentResult> {
  
  let filterInstructions = "";
  if (dateRange.start && dateRange.end) {
    filterInstructions += ` Focus on patents filed between ${dateRange.start} and ${dateRange.end}.`;
  }
  if (patentOffice) {
    filterInstructions += ` Prioritize results from the ${patentOffice}.`;
  }

  const prompt = `
    You are a Bloomberg Terminal Patent Intelligence Agent. 
    Analyze the following query related to patents, technology, or research: "${query}"
    
    ${filterInstructions}

    ${deepSearch ?
      `Perform a DEEP and WIDE search. Provide a comprehensive analysis with a large number of citations and sources. The summary should be more detailed.` :
      `Provide a detailed, structured response for researchers and journalists.`
    }

    Format your response as a valid JSON object with the following structure:
    {
      "summary": "A concise, technical summary in Bloomberg style (ALL CAPS HEADERS, DIRECT LANGUAGE). Use markdown for bolding. Identify key entities and embed markdown links to relevant external sources (like Wikipedia) directly in the summary text.",
      "sources": [{"title": "Source Title", "url": "URL", "snippet": "Brief context", "type": "patent|article|other"}],
      "citations": [{"id": "1", "text": "Citation details"}],
      "keyData": [{"label": "MARKET CAP IMPACT", "value": "HIGH"}, {"label": "PATENT FILING TREND", "value": "+12% YoY"}],
      "knowledgeGraph": {
        "nodes": [{"id": "string", "name": "string", "type": "company|person|technology"}],
        "links": [{"source": "id", "target": "id", "label": "string"}]
      },
      "bibtex": "A string containing all citations in BibTeX format.",
      "trendData": [{"year": 2020, "count": 120}],
      "swot": {
        "strengths": ["string"],
        "weaknesses": ["string"],
        "opportunities": ["string"],
        "threats": ["string"]
      },
      "keyPlayers": [{
        "name": "string",
        "type": "company|person",
        "patentCount": 123,
        "profile": "A brief summary of the player's role and significance in this area."
      }],
      "whiteSpaceAnalysis": "A textual analysis of the patent landscape, identifying potential areas for new innovation.",
      "patentValuation": {
        "valuation": "High|Medium|Low",
        "justification": "A brief justification for the valuation."
      }
    }
    
    Keep the tone professional, dense with information, and objective. 
    If the query is general, provide relevant patent landscape information.
  `;

  let lastError: any = null;

  for (const modelName of MODELS) {
    try {
      const ai = getGenAI();
      const model = ai.getGenerativeModel({ model: modelName });
      const result = await model.generateContent(prompt);
      const response = result.response;
      const text = response.text();

      // Parse JSON with sanitization for common AI formatting issues
      const parsed = parseAIJson(text);
      return parsed as PatentResult;
    } catch (error: any) {
      lastError = error;
      const errorMessage = error?.message || "";
      const errorName = error?.name || "";

      // Retry with next model for: 404, 429, quota errors, or JSON parse errors
      const isRetryable =
        errorMessage.includes("404") ||
        errorMessage.includes("not found") ||
        errorMessage.includes("429") ||
        errorMessage.includes("quota") ||
        errorName === "SyntaxError" ||
        errorMessage.includes("JSON");

      if (isRetryable) {
        console.warn(`Model ${modelName} failed (${errorName}: ${errorMessage.slice(0, 100)}), trying fallback...`);
        continue;
      }

      console.error(`Error with model ${modelName}:`, error);
    }
  }

  // If we reach here, all models failed
  let finalErrorMessage = lastError?.message || "SERVICE_UNAVAILABLE";
  if (finalErrorMessage.includes("429") || finalErrorMessage.includes("quota")) {
    finalErrorMessage = "SECURE CONNECTION ESTABLISHED. INTELLIGENCE QUOTA EXCEEDED ACROSS ALL MODELS. PLEASE CHECK API KEY BILLING/LIMITS.";
  } else if (finalErrorMessage.includes("404") || finalErrorMessage.includes("not found")) {
    finalErrorMessage = "SECURE CONNECTION FAILED: COMPATIBLE INTELLIGENCE MODELS NOT FOUND. CONTACT SYSTEM ADMINISTRATOR.";
  }

  return {
    summary: `ERROR: ${finalErrorMessage}`,
    sources: [],
    citations: [],
    keyData: [{ label: "STATUS", value: "ERROR" }]
  };
}
