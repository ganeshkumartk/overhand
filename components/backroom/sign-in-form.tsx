'use client';
import { useActionState, useState } from 'react';
import { signInAction } from './actions';
import { Button, Field, input } from './ui';
export function SignInForm() {
  const [s, go, busy] = useActionState(signInAction, { message: '' }), [user, setUser] = useState('');
  return (
    <form action={go} className="grid gap-4">
      <Field label="Username">{f => <input {...f} name="user" value={user} onChange={e => setUser(e.target.value)} required autoFocus autoComplete="username" autoCapitalize="none" spellCheck={false} className={input} />}</Field>
      <Field label="Password">{f => <input {...f} name="password" type="password" required autoComplete="current-password" className={input} />}</Field>
      <p role="alert" className="text-clay empty:hidden">{s.message}</p><Button kind="solid" type="submit" disabled={busy} className="mt-1">{busy ? 'Checking' : 'Sign in'}</Button>
    </form>
  );
}
