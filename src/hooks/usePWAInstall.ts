import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type ClientPlatform = 'windows' | 'macos' | 'linux' | 'chromeos' | 'android' | 'ios' | 'other';

function detectPlatform(): { platform: ClientPlatform; label: string; isIOS: boolean } {
  if (typeof window === 'undefined') {
    return { platform: 'other', label: 'Your Device', isIOS: false };
  }
  const ua = window.navigator.userAgent.toLowerCase();
  const isTouchMac = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  if (/iphone|ipad|ipod/.test(ua) || isTouchMac) {
    return { platform: 'ios', label: 'iPhone / iPad', isIOS: true };
  }
  if (/android/.test(ua)) {
    return { platform: 'android', label: 'Android', isIOS: false };
  }
  if (/cros/.test(ua)) {
    return { platform: 'chromeos', label: 'ChromeOS', isIOS: false };
  }
  if (/win/.test(ua)) {
    return { platform: 'windows', label: 'Windows', isIOS: false };
  }
  if (/mac/.test(ua)) {
    return { platform: 'macos', label: 'macOS', isIOS: false };
  }
  if (/linux/.test(ua)) {
    return { platform: 'linux', label: 'Linux', isIOS: false };
  }
  return { platform: 'other', label: 'Your Device', isIOS: false };
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [{ platform, label: platformLabel, isIOS }, setPlatformInfo] = useState(() =>
    detectPlatform()
  );

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: window-controls-overlay)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(standalone);
    setPlatformInfo(detectPlatform());

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable';
    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
      return outcome;
    } catch {
      return 'unavailable';
    }
  };

  return {
    isInstallable: deferredPrompt !== null,
    isInstalled,
    isIOS,
    platform,
    platformLabel,
    install,
  };
}

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return isOnline;
}
