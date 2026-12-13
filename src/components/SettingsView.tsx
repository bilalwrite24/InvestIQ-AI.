import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { LogOut, Moon, ShieldCheck, Sun } from 'lucide-react';
import { auth, googleProvider, isFirebaseReady } from '../lib/firebase';
import { upsertUserProfile } from '../lib/firestoreStore';

interface SettingsViewProps {
  user: User | null;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  geminiConfigured: boolean;
  geminiModel: string;
  isDemoMode: boolean;
  onToggleDemoMode: (enabled: boolean) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  user,
  theme,
  onToggleTheme,
  geminiConfigured,
  geminiModel,
  isDemoMode,
  onToggleDemoMode,
}) => {
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [name, setName] = useState(user?.displayName || '');
  const [organization, setOrganization] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleGoogleSignIn = async () => {
    if (!auth) return;
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await upsertUserProfile({
        uid: cred.user.uid,
        name: cred.user.displayName || 'InvestIQ Analyst',
        email: cred.user.email || '',
      });
      setStatusMsg('Signed in with Google and synced Firestore profile.');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      if (authMode === 'reset') {
        await sendPasswordResetEmail(auth, email.trim());
        setStatusMsg('Password reset instructions sent if the account exists.');
      } else if (authMode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) {
          await updateProfile(cred.user, { displayName: name.trim() });
        }
        await sendEmailVerification(cred.user).catch(() => undefined);
        setStatusMsg(
          'Account created. Please check your inbox to verify your email address before saving private Firestore records.'
        );
      } else {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        if (cred.user.emailVerified) {
          await upsertUserProfile({
            uid: cred.user.uid,
            name: cred.user.displayName || 'InvestIQ Analyst',
            email: cred.user.email || email.trim(),
          });
        }
        setStatusMsg('Signed in successfully.');
      }
    } catch (err: unknown) {
      const raw = err instanceof Error ? err.message : 'Authentication failed.';
      if (raw.includes('operation-not-allowed')) {
        setErrorMsg(
          'Email/Password sign-in is not yet enabled in the Firebase Console Authentication > Sign-in method tab. Use Google Sign-In above, or enable Email/Password in Firebase Console.'
        );
      } else {
        setErrorMsg(raw);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !auth) return;
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await updateProfile(user, { displayName: name.trim() || user.displayName });
      if (user.emailVerified) {
        await upsertUserProfile({
          uid: user.uid,
          name: name.trim() || user.displayName || 'InvestIQ Analyst',
          email: user.email || '',
          organization: organization.trim(),
        });
      }
      setStatusMsg('Analyst profile updated.');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    if (!auth) return;
    await signOut(auth);
    setStatusMsg('Signed out cleanly.');
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold font-display tracking-tight">
          Settings, Account &amp; System Configuration
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Manage your Firebase Authentication session, interface theme, and demonstration workspace mode.
        </p>
      </div>

      {statusMsg && (
        <div className="p-3.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-xs text-emerald-700 dark:text-emerald-300">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-xl border border-red-500/40 bg-red-500/10 text-xs text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Account & Auth */}
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-500" />
            <h2 className="font-display font-semibold text-base">Analyst Authentication</h2>
          </div>

          {!isFirebaseReady ? (
            <p className="text-xs text-slate-500">Firebase is not configured.</p>
          ) : user ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <img
                  src="/src/assets/images/analyst_avatar_default_1797178068918.jpg"
                  alt="Analyst avatar"
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">
                    {user.displayName || 'InvestIQ Analyst'}
                  </div>
                  <div className="text-xs text-slate-500 truncate">{user.email}</div>
                  <div className="text-[11px] text-slate-400">
                    {user.emailVerified ? 'Verified Account · Firestore Sync Active' : 'Email verification pending'}
                  </div>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-3">
                <div>
                  <label htmlFor="profile-name" className="block text-xs font-medium mb-1">
                    Display Name
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={user.displayName || 'Your name'}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label htmlFor="profile-org" className="block text-xs font-medium mb-1">
                    Organization / Fund (Optional)
                  </label>
                  <input
                    id="profile-org"
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="e.g., Horizon Capital Research"
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div className="flex items-center justify-between gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
                  >
                    Save Profile
                  </button>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:border-red-500 hover:text-red-500"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="space-y-4">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={busy}
                className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors"
              >
                Continue with Google
              </button>

              <div className="flex items-center gap-2 text-xs text-slate-400">
                <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
                <span>or email credentials</span>
                <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
              </div>

              <div className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg text-xs">
                {(['signin', 'signup', 'reset'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setAuthMode(m)}
                    className={`flex-1 py-1.5 rounded-md font-medium capitalize ${
                      authMode === m
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-500'
                    }`}
                  >
                    {m === 'signin' ? 'Sign In' : m === 'signup' ? 'Sign Up' : 'Reset'}
                  </button>
                ))}
              </div>

              <form onSubmit={handleEmailAuth} className="space-y-3">
                {authMode === 'signup' && (
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full Name"
                    aria-label="Full Name"
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                )}
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  aria-label="Email Address"
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
                {authMode !== 'reset' && (
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password (min 6 characters)"
                    aria-label="Password"
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2 px-4 rounded-lg border border-slate-300 dark:border-slate-700 hover:border-blue-500 text-xs font-semibold"
                >
                  {authMode === 'signin'
                    ? 'Sign In with Email'
                    : authMode === 'signup'
                      ? 'Create Account'
                      : 'Send Password Reset Email'}
                </button>
              </form>
            </div>
          )}
        </section>

        {/* Appearance & Environment */}
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <h2 className="font-display font-semibold text-base">Workspace Preferences</h2>

          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <div className="text-sm font-medium">Interface Theme</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Institutional Dark Navy or High-Contrast Light
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              {theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <div className="text-sm font-medium">Demonstration Workspace</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Inspect pre-loaded private company research without live API credits
              </div>
            </div>
            <button
              type="button"
              onClick={() => onToggleDemoMode(!isDemoMode)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium ${
                isDemoMode
                  ? 'bg-amber-600 text-white'
                  : 'border border-slate-200 dark:border-slate-700'
              }`}
            >
              {isDemoMode ? 'Demo Loaded' : 'Load Demo'}
            </button>
          </div>

          <div className="space-y-2 text-xs">
            <div className="font-medium text-slate-900 dark:text-white">
              Server Integration Readiness
            </div>
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
              <span>Gemini AI Engine ({geminiModel})</span>
              <span className={geminiConfigured ? 'text-emerald-500 font-medium' : 'text-amber-500 font-medium'}>
                {geminiConfigured ? 'Configured on Server' : 'Requires GEMINI_API_KEY in Secrets'}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
              <span>Firebase Auth &amp; Firestore</span>
              <span className={isFirebaseReady ? 'text-emerald-500 font-medium' : 'text-amber-500 font-medium'}>
                {isFirebaseReady ? 'Connected' : 'Not Configured'}
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
