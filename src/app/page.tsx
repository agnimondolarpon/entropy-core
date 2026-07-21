import { currentUser } from '@clerk/nextjs/server';
import { UserButton } from '@clerk/nextjs';

export default async function Home() {
  // If we've reached this point, middleware.ts has already verified the
  // user is signed in (this route isn't in the public matcher), so
  // currentUser() should never be null here in normal operation.
  const user = await currentUser();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="h-8 w-8 rounded-full bg-accent" aria-hidden="true" />
      <h1 className="font-serif text-2xl font-medium text-text-primary">
        Entropy Core
      </h1>
      <p className="max-w-sm text-sm text-text-secondary">
        Step 3: signed in as{' '}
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
