/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // pdf-parse / mammoth read files at request time and pull in
  // some Node-only internals — keep them out of the client bundle
  // and let the server resolve them normally.
  serverExternalPackages: ['pdf-parse', 'mammoth'],
  images: {
    // Grok-bound images are base64-encoded client-side (Section 8 of the
    // spec), so we don't need a remote image loader here yet. Left open
    // for later if we add avatar hosting, etc.
    remotePatterns: [],
  },
};

module.exports = nextConfig;
