import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSettings } from '@/lib/store';
import { adminPath } from '@/lib/store/admin-path';
import { missingSetup, readSession } from '@/lib/store/auth';
import { sessionCookie } from '../guard';
import { SignInForm } from '../sign-in-form';
export const metadata: Metadata = { title: 'Sign in' };
export default async function Page() {
  if (await readSession(await sessionCookie()).catch(() => null)) redirect(adminPath()); const missing = missingSetup(), { name } = await getSettings();
  return (
    <main className="grid min-h-dvh place-items-center bg-shell px-4 py-10"><div className={`w-full rounded-lg bg-page p-6 md:p-9 ${missing.length ? 'max-w-[600px]' : 'max-w-[400px]'}`}>
      <p className="font-display text-[1.1875rem] font-semibold tracking-[-.03em]">{name}</p><h1 className="mt-7 mb-5 text-[1.75rem] leading-tight">{missing.length ? 'Set up the admin first' : 'Sign in to the packing room'}</h1>
      {missing.length ? <div className="grid gap-4"><p>Nobody can sign in yet, because no username and password have been chosen. There is no default one.</p>
        <ol className="grid list-decimal gap-3 pl-5"><li>Open a terminal in the folder of this website and run<code className="mt-1.5 block overflow-x-auto rounded-md bg-mist px-3 py-2 font-mono text-[.875rem]">node scripts/admin-create.mjs</code></li><li>Choose a username and a password of at least 12 letters. They are saved in .env.local, and the password only as a hash that cannot be read back.</li><li>Restart the website and reload this page.</li></ol>
        <p className="text-soft">On a host such as Vercel, add --print to the command and copy the three lines into the environment variables of the project. Missing now: {missing.join(', ')}.</p></div> : <SignInForm />}
    </div></main>
  );
}
