import type { Metadata } from 'next';
import '@fontsource/rajdhani/500.css';
import '@fontsource/rajdhani/600.css';
import '@fontsource/rajdhani/700.css';
import '@fontsource/share-tech-mono/400.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'NEXUS: The Last Protocol',
  description: 'A top-down cybersecurity adventure. Everything runs locally in your browser.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
