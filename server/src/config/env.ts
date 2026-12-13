import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

export interface FirebaseAppletConfig {
  projectId?: string;
  firestoreDatabaseId?: string;
}

export function loadFirebaseAppletConfig(): FirebaseAppletConfig {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const raw = fs.readFileSync(configPath, 'utf-8');
      const parsed = JSON.parse(raw) as FirebaseAppletConfig;
      if (parsed.projectId && parsed.projectId !== 'remixed-project-id') {
        return parsed;
      }
    }
  } catch {
    // Ignore parse errors; handled gracefully downstream
  }
  return {
    projectId: process.env.FIREBASE_PROJECT_ID || undefined,
  };
}

export const ENV = {
  PORT: Number(process.env.PORT || 3000),
  NODE_ENV: process.env.NODE_ENV || 'development',
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-4-hydrogen',
  APP_URL: process.env.APP_URL || 'http://localhost:3000',
};

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY || '';
  return Boolean(key && key !== 'MY_GEMINI_API_KEY' && key.trim().length > 10);
}
