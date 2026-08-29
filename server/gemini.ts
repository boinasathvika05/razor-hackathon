import { GoogleGenAI } from '@google/genai';

let aiClient: GoogleGenAI | null = null;
export const AI_MODEL = 'gemini-3.7-flash';

// In-memory cache for prompt responses to prevent redundant API consumption
const responseCache = new Map<string, { text: string; timestamp: number }>();
const CACHE_TTL_MS = 1000 * 60 * 30; // 30 minutes cache

// Quota / Rate-limit Circuit Breaker state
let quotaExceededUntil = 0;
let lastQuotaWarningLogged = 0;

export function getGeminiClient(): GoogleGenAI | null {
  if (!process.env.GEMINI_API_KEY) {
    return null;
  }

  // If circuit breaker is active due to 429/quota exhaustion, return null to use deterministic fallbacks cleanly
  if (Date.now() < quotaExceededUntil) {
    return null;
  }

  if (!aiClient) {
    try {
      aiClient = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
    } catch {
      return null;
    }
  }

  return aiClient;
}

export function isGeminiAvailable(): boolean {
  if (!process.env.GEMINI_API_KEY) return false;
  return Date.now() >= quotaExceededUntil;
}

export interface SafeGeminiCallOptions {
  prompt: string;
  responseMimeType?: string;
  systemInstruction?: string;
  cacheKey?: string;
  timeoutMs?: number;
}

/**
 * Executes a Gemini API call safely with automatic in-memory caching,
 * rate-limiting circuit breaker on 429 quota exhaustion, strict timeout, and clean silent fallback.
 */
export async function callGeminiSafe(options: SafeGeminiCallOptions): Promise<string | null> {
  const { prompt, responseMimeType, cacheKey, timeoutMs = 2500 } = options;

  // 1. Check cache first
  const key = cacheKey || prompt.slice(0, 160);
  const cached = responseCache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.text;
  }

  // 2. Check circuit breaker status
  if (!isGeminiAvailable()) {
    return null;
  }

  const ai = getGeminiClient();
  if (!ai) {
    return null;
  }

  try {
    const config: Record<string, unknown> = {};
    if (responseMimeType) {
      config.responseMimeType = responseMimeType;
    }

    const timeoutPromise = new Promise<null>((resolve) => {
      setTimeout(() => resolve(null), timeoutMs);
    });

    const generatePromise = (async (): Promise<string | null> => {
      try {
        const response = await ai.models.generateContent({
          model: AI_MODEL,
          contents: prompt,
          config,
        });
        const text = response.text ? response.text.trim() : null;
        if (text) {
          responseCache.set(key, { text, timestamp: Date.now() });
        }
        return text;
      } catch (err: unknown) {
        const errMsg = (err as Error)?.message || String(err);
        const isQuotaError =
          errMsg.includes('429') ||
          errMsg.includes('RESOURCE_EXHAUSTED') ||
          errMsg.includes('Quota exceeded') ||
          errMsg.includes('rate-limit');

        if (isQuotaError) {
          quotaExceededUntil = Date.now() + 60 * 1000;
          const now = Date.now();
          if (now - lastQuotaWarningLogged > 30000) {
            lastQuotaWarningLogged = now;
            console.info(
              '[Gemini Client] API rate limit/quota reached (429). Seamlessly using deterministic business rules engine for 60s.'
            );
          }
        }
        return null;
      }
    })();

    return await Promise.race([generatePromise, timeoutPromise]);
  } catch {
    return null;
  }
}
