import type { Metadata, Viewport } from 'next';
import { Inter, Newsreader } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const newsreader = Newsreader({
  subsets: ['latin'],
  variable: '--font-newsreader',
  style: ['normal', 'italic'],
  weight: ['400', '500'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Evolving Canvas · Tactile Audio-Visual Mental Health Sanctuary',
  description:
    'A living torn-paper collage canvas and modular indie soundscape for quiet emotional release, keepsake wallpapers, and a private Visual Diary.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Evolving Canvas',
  },
};

export const viewport: Viewport = {
  themeColor: '#14171B',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${newsreader.variable} dark`}>
      <body className="font-sans bg-[#14171B] text-white antialiased selection:bg-[#F2B463]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
