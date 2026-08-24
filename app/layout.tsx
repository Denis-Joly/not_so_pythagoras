import type { Metadata } from 'next';
import './globals.css';

const canonicalUrl = 'https://denis-joly.github.io/not_so_pythagoras/';
const title = 'Not So Pythagoras — Curved-space geometry lab';
const description =
  'A geometric brain teaser made testable: explore right geodesic triangles in constant-curvature geometries and compare their shortest paths with the Euclidean Pythagorean prediction.';

export const metadata: Metadata = {
  metadataBase: new URL(canonicalUrl),
  title,
  description,
  authors: [{ name: 'Denis Joly', url: 'https://github.com/Denis-Joly' }],
  creator: 'Denis Joly',
  publisher: 'Denis Joly',
  alternates: { canonical: canonicalUrl },
  icons: {
    icon: 'https://denis-joly.github.io/not_so_pythagoras/favicon.png',
  },
  openGraph: {
    title,
    description,
    type: 'website',
    siteName: 'Not So Pythagoras',
    locale: 'en_US',
    url: canonicalUrl,
    images: [
      {
        url: 'https://denis-joly.github.io/not_so_pythagoras/og.png',
        width: 1731,
        height: 909,
        alt: 'Right geodesic triangles on negatively curved, flat, and positively curved geometries.',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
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
