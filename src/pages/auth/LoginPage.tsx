import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/common/Button';
import { Field, Input } from '@/components/common/Input';
import { useAuth } from '@/contexts/AuthContext';
import { getErrorMessage } from '@/lib/errors';

export function LoginPage() {
  const { signIn, isStaff, loading, configured, session } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/admin';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // If already logged in as staff, redirect to dashboard
  useEffect(() => {
    if (!loading && isStaff) {
      window.location.replace(from);
    }
  }, [isStaff, loading, from]);

  // If logged in but NOT staff, show error
  useEffect(() => {
    if (!loading && session && !isStaff) {
      setError('This account does not have staff access.');
    }
  }, [isStaff, loading, session]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await signIn(email, password);
      // signIn sets session/profile; the useEffect above will redirect once isStaff becomes true
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid credentials or insufficient permissions.'));
    } finally {
      setSubmitting(false);
    }
  }

  // While loading or not staff, show the login form
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-950 px-4">
      <form onSubmit={onSubmit} className="w-full max-w-md space-y-4 rounded-2xl border border-line bg-ink-900 p-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-live">Staff access</p>
          <h1 className="font-display text-3xl uppercase">Admin login</h1>
        </div>
        {!configured ? (
          <p className="rounded-lg bg-warn/10 p-3 text-sm text-warn">
            Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY before signing in.
          </p>
        ) : null}
        {import.meta.env.VITE_AUTH_BYPASS === 'true' ? (
          <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive border border-destructive/20">
            ⚠️ Insecure development mode: login bypass is active. Any email/password works. Do not use in production.
          </p>
        ) : null}
        <Field label="Email">
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label="Password">
          <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        <Button className="w-full" disabled={submitting || !configured} type="submit">
          {submitting ? 'Signing in…' : 'Sign in'}
        </Button>
        <Link to="/" className="block text-center text-sm text-slate-400">
          Back to public site
        </Link>
      </form>
    </div>
  );
}
