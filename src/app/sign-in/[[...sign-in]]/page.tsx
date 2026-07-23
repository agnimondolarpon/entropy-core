import { SignIn } from '@clerk/nextjs';

export default function SignInPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      {/* forceRedirectUrl overrides any ?redirect_url= query param Clerk
          might attach (e.g. from middleware bouncing an unauthenticated
          request off a protected route like /settings). Without this,
          logging back out from Settings and signing in again would
          land back on Settings instead of a fresh homepage — the exact
          bug reported: sign-in should always mean "start at home". */}
      <SignIn forceRedirectUrl="/" />
    </main>
  );
}
