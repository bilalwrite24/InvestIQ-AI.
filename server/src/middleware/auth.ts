import type { NextFunction, Request, Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { loadFirebaseAppletConfig } from '../config/env';

export interface AuthenticatedRequest extends Request {
  user?: {
    uid: string;
    email?: string;
    emailVerified?: boolean;
  };
}

let authInitAttempted = false;
let firebaseAuthAvailable = false;

function getFirebaseAdminAuth() {
  if (!authInitAttempted) {
    authInitAttempted = true;
    const cfg = loadFirebaseAppletConfig();
    if (cfg.projectId && cfg.projectId !== 'remixed-project-id') {
      try {
        const app = getApps().length
          ? getApp()
          : initializeApp({ projectId: cfg.projectId });
        getAuth(app);
        firebaseAuthAvailable = true;
      } catch {
        firebaseAuthAvailable = false;
      }
    }
  }
  if (!firebaseAuthAvailable) return null;
  return getAuth(getApp());
}

/**
 * Verifies a Firebase ID token when Authorization: Bearer <token> is supplied.
 * Note: verifyIdToken(token) works on any Firebase project without IAM permissions.
 */
export async function optionalFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ error: 'Invalid Authorization bearer token.' });
  }

  const adminAuth = getFirebaseAdminAuth();
  if (!adminAuth) {
    return res.status(503).json({ error: 'Firebase authentication verification is not configured on the server.' });
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      emailVerified: decoded.email_verified,
    };
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

export async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Please sign in to perform this action.' });
  }

  await optionalFirebaseAuth(req, res, () => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    return next();
  });
}
