"use client";

import { useState, useEffect } from 'react';

// Enhanced interface for Telegram Haptic Feedback
interface TelegramWebApp {
  initDataUnsafe: {
    user?: {
      id: number;
      first_name: string;
      last_name?: string;
      username?: string;
      photo_url?: string;
    };
    start_param?: string;
  };
  expand: () => void;
  ready: () => void;
  onEvent: (eventType: 'viewportChanged', eventHandler: () => void) => void;
  offEvent: (eventType: 'viewportChanged', eventHandler: () => void) => void;
  isClosingConfirmationEnabled: boolean;
  enableClosingConfirmation: () => void;
  HapticFeedback: {
    impactOccurred: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
    notificationOccurred: (type: 'error' | 'success' | 'warning') => void;
    selectionChanged: () => void;
  };
  openTelegramLink: (url: string) => void;
}

const mockWebApp: TelegramWebApp = {
  initDataUnsafe: {
    user: {
      id: 7570977259,
      first_name: 'Admin',
      username: 'admin_user',
      photo_url: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=Admin',
    },
  },
  expand: () => console.log('WebApp expand() called'),
  ready: () => console.log('WebApp ready() called'),
  onEvent: () => console.log('WebApp onEvent called'),
  offEvent: () => console.log('WebApp offEvent called'),
  isClosingConfirmationEnabled: true,
  enableClosingConfirmation: () => console.log('WebApp enableClosingConfirmation called'),
  HapticFeedback: {
    impactOccurred: (style) => console.log(`Haptic Impact: ${style}`),
    notificationOccurred: (type) => console.log(`Haptic Notification: ${type}`),
    selectionChanged: () => console.log('Haptic Selection Changed'),
  },
  openTelegramLink: (url) => console.log(`Opening Telegram Link: ${url}`)
};

export function useTelegram() {
  const [webApp, setWebApp] = useState<TelegramWebApp | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const app = (window as any)?.Telegram?.WebApp;
    if (app) {
      app.ready();
      app.expand();
      setWebApp(app);
      setIsReady(true);
    } else {
      setWebApp(mockWebApp);
      setIsReady(true);
    }
  }, []);

  return {
    webApp,
    user: webApp?.initDataUnsafe?.user,
    startParam: webApp?.initDataUnsafe?.start_param,
    isReady
  };
}
