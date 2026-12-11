import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/lib/auth-context';
import { ThemeProvider } from '@/components/theme/theme-provider';
import { ThemeScript } from '@/components/theme/theme-script';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { mergeSiteMetadataWithIcons } from '@/lib/seo/metadata';

const DEFAULT_METADATA: Metadata = {
  title: 'SiteBuilder - Website Builder & Social Posting',
  description: 'Build your online store and share content across social platforms',
};

export async function generateMetadata(): Promise<Metadata> {
  const config = await loadSiteConfigFromDisk();
  if (!config) return DEFAULT_METADATA;
  return mergeSiteMetadataWithIcons(
    {
      title: config.name,
      description: config.description || config.name,
    },
    config
  );
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover' as const,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-screen bg-[var(--background)] text-[var(--foreground)] antialiased">
        <ThemeProvider>
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
