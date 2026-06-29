import type { Metadata } from 'next';
import '@/styles/globals.css';
import '@/styles/components.css';

export const metadata: Metadata = {
  title: 'BPVision AI — Intelligent Blood Pressure Monitor',
  description: 'AI-powered blood pressure monitoring and health analytics for better cardiovascular health',
  keywords: ['blood pressure', 'health monitoring', 'AI healthcare', 'hypertension', 'cardiovascular'],
  authors: [{ name: 'BPVision AI Team' }],
  icons: {
    icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>❤️</text></svg>",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}
