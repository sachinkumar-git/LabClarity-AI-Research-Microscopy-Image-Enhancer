/** Sign-in / create-account form: its own route (/signin, /register) and the stand-in for any private page. */
import { FlaskConical, LogIn, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Alert } from '../components/common/Alert.jsx';
import { Button } from '../components/common/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const fieldCls = 'h-11 w-full rounded-xl border border-line bg-ink-950/60 px-3 text-sm text-slate-100 focus:border-brand-400/60 focus:outline-none';
export const PASSWORD_MIN = 12;

export function SignInPage({ initialMode = 'signin', reason }) {
  const { signIn, registrationOpen, error: sessionError } = useAuth();
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const creating = mode === 'register' && registrationOpen;

  async function submit(event) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await signIn(email.trim(), password, { create: creating });
    } catch (err) {
      setError(err.details?.length ? `${err.message}: ${err.details.join('; ')}` : err.message);
      setPassword('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-[calc(100vh-12rem)] place-items-center px-4 py-12">
      <form onSubmit={submit} className="w-full max-w-sm space-y-5 rounded-2xl border border-line bg-ink-900/70 p-6 shadow-xl" noValidate>
        <div className="space-y-1 text-center">
          <span className="mx-auto grid size-11 place-items-center rounded-xl bg-brand-600 text-on-brand"><FlaskConical className="size-5" aria-hidden /></span>
          <h1 className="pt-2 text-xl font-semibold text-white">{creating ? 'Create your LabClarity account' : 'Sign in to LabClarity'}</h1>
          <p className="text-sm text-slate-400">{reason ?? 'Your experiments and images are private to your account.'}</p>
        </div>
        {(error || sessionError) && <Alert tone="error">{error || 'Cannot reach the LabClarity server.'}</Alert>}
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-200">Email</span>
          <input type="email" autoComplete="username" required maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} className={fieldCls} />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-200">Password</span>
          <input
            type="password" required maxLength={128} minLength={creating ? PASSWORD_MIN : undefined}
            autoComplete={creating ? 'new-password' : 'current-password'}
            value={password} onChange={(e) => setPassword(e.target.value)} className={fieldCls}
          />
          {creating && <span className="text-xs text-slate-500">At least {PASSWORD_MIN} characters. A passphrase works well.</span>}
        </label>
        <Button type="submit" className="w-full" loading={busy} icon={creating ? UserPlus : LogIn} disabled={!email || !password}>
          {creating ? 'Create account' : 'Sign in'}
        </Button>
        {registrationOpen ? (
          <p className="text-center text-sm text-slate-400">
            {creating ? 'Already have an account?' : 'New to LabClarity?'}{' '}
            <button type="button" className="font-medium text-brand-300 hover:underline" onClick={() => { setMode(creating ? 'signin' : 'register'); setError(null); }}>
              {creating ? 'Sign in' : 'Create an account'}
            </button>
          </p>
        ) : (
          <p className="text-center text-xs text-slate-500">Accounts are created by your LabClarity administrator.</p>
        )}
      </form>
    </main>
  );
}
