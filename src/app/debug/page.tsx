import { currentUser } from '@clerk/nextjs/server';
import { UserButton } from '@clerk/nextjs';

export default async function DebugPage() {
  const user = await currentUser();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="h-8 w-8 rounded-full bg-accent" aria-hidden="true" />
      <h1 className="font-serif text-2xl font-medium text-text-primary">
        Entropy Core — debug
      </h1>
      <p className="max-w-sm text-sm text-text-secondary">
        Signed in as{' '}
        <span className="text-text-primary">
          {user?.primaryEmailAddress?.emailAddress ?? user?.username ?? 'you'}
        </span>
        . Tap below to confirm the database connects and your user record
        exists.
      </p>
      <a
        href="/api/db-check"
        className="rounded-pill bg-accent px-4 py-2 text-sm font-medium text-accent-fg"
      >
        Run DB check
      </a>
      <UserButton afterSignOutUrl="/sign-in" />
    </main>
  );
}
