import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.scss';

export const metadata: Metadata = {
  description: '24 stations that never stop. Tune in and catch whatever is on.',
  icons: { icon: { url: '/logo-icon.png', type: 'image/png' } },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <title>GTA 6 radio</title>
      </head>
      <body>{children}</body>
    </html>
  );
}
