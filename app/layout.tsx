import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://denis-joly.github.io/not_so_pythagoras/'),
  title: 'Not So Pythagoras — Curved-space geometry lab',
  description:
    'Bend space, measure geodesics, and see exactly when the Pythagorean theorem stops matching the shortest route.',
  icons: {
    icon: 'https://denis-joly.github.io/not_so_pythagoras/favicon.png',
  },
  openGraph: {
    title: 'Not So Pythagoras — Curved-space geometry lab',
    description:
      'Bend space, measure geodesics, and see exactly when a² + b² stops matching c².',
    type: 'website',
    url: 'https://denis-joly.github.io/not_so_pythagoras/',
    images: [
      {
        url: 'https://denis-joly.github.io/not_so_pythagoras/og.png',
        width: 1731,
        height: 909,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Not So Pythagoras — Curved-space geometry lab',
    description:
      'Bend space, measure geodesics, and see exactly when a² + b² stops matching c².',
    images: ['https://denis-joly.github.io/not_so_pythagoras/og.png'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
