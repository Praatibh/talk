import { GoogleGenerativeAI } from "@google/generative-ai";
import * as cheerio from 'cheerio';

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

// Model fallback list - try these in order
// Reference: https://ai.google.dev/gemini-api/docs/models
const MODELS = [
  "gemini-2.5-flash",       // Stable, fast, good balance
  "gemini-2.0-flash",       // Previous gen stable
  "gemini-2.5-flash-lite",  // Lightweight/cheaper
  "gemini-2.0-flash-lite",  // Previous gen lightweight
];

/**
 * Generate content with automatic model fallback
 */
export async function generateWithFallback(prompt: string): Promise<string> {
  const ai = getGenAI();
  let lastError: Error | null = null;

  for (const modelName of MODELS) {
    try {
      const model = ai.getGenerativeModel({ model: modelName });
      const result = await model.generateContent(prompt);
      const response = await result.response;
      return response.text();
    } catch (error: unknown) {
      lastError = error instanceof Error ? error : new Error(String(error));
      const errorMessage = lastError.message || "";

      // If it's a 404 (Model Not Found) or 429 (Quota Exceeded), try the next model
      if (errorMessage.includes("404") || errorMessage.includes("not found") ||
          errorMessage.includes("429") || errorMessage.includes("quota")) {
        console.warn(`Model ${modelName} unavailable (${errorMessage}), trying fallback...`);
        continue;
      }

      // For other errors, throw immediately
      throw lastError;
    }
  }

  throw lastError || new Error("All models failed");
}

// Allowed URL patterns for SSRF protection
const ALLOWED_DOMAINS = [
  // Patent offices
  /^https:\/\/(www\.)?patents\.google\.com/,
  /^https:\/\/(www\.)?uspto\.gov/,
  /^https:\/\/(www\.)?espacenet\.com/,
  /^https:\/\/(www\.)?epo\.org/,
  /^https:\/\/(www\.)?wipo\.int/,
  /^https:\/\/(www\.)?j-platpat\.inpit\.go\.jp/,
  // Academic sources
  /^https:\/\/(www\.)?scholar\.google\.com/,
  /^https:\/\/(www\.)?pubmed\.ncbi\.nlm\.nih\.gov/,
  /^https:\/\/(www\.)?ncbi\.nlm\.nih\.gov/,
  /^https:\/\/(www\.)?arxiv\.org/,
  /^https:\/\/(www\.)?doi\.org/,
  /^https:\/\/(www\.)?nature\.com/,
  /^https:\/\/(www\.)?science\.org/,
  /^https:\/\/(www\.)?sciencedirect\.com/,
  /^https:\/\/(www\.)?springer\.com/,
  /^https:\/\/(www\.)?link\.springer\.com/,
  /^https:\/\/(www\.)?wiley\.com/,
  /^https:\/\/(www\.)?ieee\.org/,
  /^https:\/\/(www\.)?acm\.org/,
  // News sources
  /^https:\/\/(www\.)?reuters\.com/,
  /^https:\/\/(www\.)?bloomberg\.com/,
  // Wikipedia
  /^https:\/\/[a-z]{2,3}\.wikipedia\.org/,
];

/**
 * Validate URL for SSRF protection
 */
export function validateUrl(url: string): { valid: boolean; error?: string } {
  try {
    const parsed = new URL(url);

    // Must be HTTPS
    if (parsed.protocol !== "https:") {
      return { valid: false, error: "Only HTTPS URLs are allowed" };
    }

    // Block internal/private addresses
    const hostname = parsed.hostname.toLowerCase();
    if (
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname.startsWith("192.168.") ||
      hostname.startsWith("10.") ||
      hostname.startsWith("172.") ||
      hostname === "169.254.169.254" || // Cloud metadata
      hostname.endsWith(".internal") ||
      hostname.endsWith(".local")
    ) {
      return { valid: false, error: "Internal URLs are not allowed" };
    }

    // Check against allowed domains
    const isAllowed = ALLOWED_DOMAINS.some(pattern => pattern.test(url));
    if (!isAllowed) {
      return {
        valid: false,
        error: "URL domain not in allowed list. Allowed: patent offices, academic sources, major news sites, and Wikipedia."
      };
    }

    return { valid: true };
  } catch {
    return { valid: false, error: "Invalid URL format" };
  }
}

/**
 * Fetch URL content with timeout
 */
export async function fetchWithTimeout(url: string, timeoutMs = 30000): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; PatentIntelligence/1.0)'
      }
    });
    return response;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Extract main content from HTML, filtering out scripts, styles, and navigation
 */
export function extractContent(html: string): string {
  const $ = cheerio.load(html);

  // Remove non-content elements
  $('script, style, nav, header, footer, aside, .sidebar, .navigation, .menu, .ads, .advertisement, noscript, iframe').remove();

  // Try to find main content area
  let content = '';
  const mainSelectors = ['main', 'article', '[role="main"]', '.content', '.main-content', '#content', '#main'];

  for (const selector of mainSelectors) {
    const mainContent = $(selector).text().trim();
    if (mainContent && mainContent.length > 200) {
      content = mainContent;
      break;
    }
  }

  // Fallback to body if no main content found
  if (!content) {
    content = $('body').text();
  }

  // Clean up whitespace
  content = content
    .replace(/\s+/g, ' ')
    .replace(/\n\s*\n/g, '\n')
    .trim();

  // Limit content length to avoid token limits
  const maxLength = 50000;
  if (content.length > maxLength) {
    content = content.substring(0, maxLength) + '... [truncated]';
  }

  return content;
}
