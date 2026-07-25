import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

// Only sign-in/sign-up (and their Clerk sub-routes) and shared-chat
// links are public. Everything else — the chat UI, API routes,
// settings — requires auth. Share links must stay public: the whole
// point is that someone without an account can open one.
const isPublicRoute = createRouteMatcher([
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/share/(.*)',
  '/api/share/(.*)',
]);

export default clerkMiddleware(async (auth, req) => {
  if (!isPublicRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};
