import { GoogleGenAI, Type } from '@google/genai';
import { ENV, isGeminiConfigured } from '../config/env';

let cachedClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  if (!isGeminiConfigured()) {
    const err = new Error(
      'GEMINI_API_KEY is not configured. Add your Gemini API key in Settings > Secrets to run live AI research.'
    );
    (err as Error & { code?: string; status?: number }).code = 'GEMINI_NOT_CONFIGURED';
    (err as Error & { code?: string; status?: number }).status = 503;
    throw err;
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

export interface GroundedSourceChunk {
  title: string;
  url: string;
}

export async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = msg.includes('429') || msg.includes('503') || msg.includes('UNAVAILABLE');
      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 600 * Math.pow(2, attempt - 1)));
    }
  }
  throw lastErr;
}

export async function runSearchGroundedResearch(prompt: string, systemInstruction: string): Promise<{
  text: string;
  sources: GroundedSourceChunk[];
}> {
  const ai = getGeminiClient();
  const response = await withRetry(() =>
    ai.models.generateContent({
      model: ENV.GEMINI_MODEL,
      contents: prompt,
      config: {
        systemInstruction,
        tools: [{ googleSearch: {} }],
      },
    })
  );

  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  const sources: GroundedSourceChunk[] = [];
  const seen = new Set<string>();

  for (const chunk of chunks) {
    const uri = chunk?.web?.uri;
    const title = chunk?.web?.title;
    if (uri && /^https?:\/\//i.test(uri) && !seen.has(uri)) {
      seen.add(uri);
      sources.push({
        url: uri,
        title: title || uri,
      });
    }
  }

  return {
    text: response.text || '',
    sources,
  };
}

export async function extractStructuredJson<T>(
  prompt: string,
  systemInstruction: string,
  responseSchema: Record<string, unknown>
): Promise<T> {
  const ai = getGeminiClient();
  const response = await withRetry(() =>
    ai.models.generateContent({
      model: ENV.GEMINI_MODEL,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: responseSchema as never,
      },
    })
  );

  const raw = (response.text || '{}').trim();
  return JSON.parse(raw) as T;
}

export { Type };
