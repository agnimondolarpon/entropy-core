import type { Metadata, Viewport } from 'next';
import { Fraunces, Inter } from 'next/font/google';
import { ClerkProvider } from '@clerk/nextjs';
import { dark } from '@clerk/themes';
import { ThemeInitializer } from '@/components/ThemeInitializer';
import './globals.css';

// Serif for headings (spec: "serif-style font" for welcome heading,
// side-nav wordmark, Settings title). Fraunces has the warm, slightly
// editorial character that fits "What can we tackle together?" without
// leaning formal/legal the way a Times-style serif would.
const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
  weight: ['500', '600'],
});

// Sans for body/UI text — Inter is a safe, highly legible workhorse for
// dense chat UI at small sizes on mobile.
const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Entropy Core',
  description: 'Entropy Core — an AI chat workspace.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#0A0A0B',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider
      appearance={{
        baseTheme: dark,
        variables: {
          colorPrimary: '#E8935A', // matches --accent default (Signal Amber)
          colorBackground: '#0A0A0B', // base.bg
          colorInputBackground: '#18181B', // base.card
          colorText: '#F5F5F4', // text.primary
          colorTextSecondary: '#9B9B9F', // text.secondary
          borderRadius: '0.75rem',
        },
      }}
    >
      <html lang="en" className={`${fraunces.variable} ${inter.variable}`}>
        <body>
          <ThemeInitializer />
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
