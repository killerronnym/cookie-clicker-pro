import type { Metadata } from 'next';
import Script from 'next/script';
import { Toaster } from '@/components/ui/toaster';
import './globals.css';

export const metadata: Metadata = {
  title: 'CookieTap Tycoon',
  description: 'A Telegram Mini App Idle Game',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&display=swap"
          rel="stylesheet"
        />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no, user-scalable=no, viewport-fit=cover"
        />
        <Script
          src="https://telegram.org/js/telegram-web-app.js"
          strategy="beforeInteractive"
        />
      </head>
      <body className="font-body antialiased min-h-[100dvh] relative">
        <div
          className="fixed inset-0 z-[-1] bg-cover bg-center bg-no-repeat opacity-40 brightness-50"
          style={{ backgroundImage: 'url("/assets/background.png")' }}
        />
        <div className="fixed inset-0 z-[-1] bg-gradient-to-b from-transparent via-background/40 to-background" />
        <>
          <div className="relative z-10 h-full w-full">
            {children}
          </div>
          <Toaster />
        </>
      </body>
    </html>
  );
}
