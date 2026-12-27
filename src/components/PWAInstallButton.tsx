import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Download,
  Laptop,
  Monitor,
  Share,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react';
import { usePWAInstall, type ClientPlatform } from '../hooks/usePWAInstall';
import { CadenceLogo } from './CadenceLogo';

interface PWAInstallButtonProps {
  variant?: 'header' | 'sidebar';
  onInstalled?: () => void;
}

type PlatformTab = 'desktop' | 'macos' | 'android' | 'ios';

function mapPlatformToTab(platform: ClientPlatform): PlatformTab {
  if (platform === 'ios') return 'ios';
  if (platform === 'android') return 'android';
  if (platform === 'macos') return 'macos';
  return 'desktop';
}

const PLATFORM_TABS: Array<{ id: PlatformTab; label: string; icon: typeof Monitor }> = [
  { id: 'desktop', label: 'Win / Linux', icon: Monitor },
  { id: 'macos', label: 'macOS', icon: Laptop },
  { id: 'android', label: 'Android', icon: Smartphone },
  { id: 'ios', label: 'iPhone / iPad', icon: Tablet },
];

export function PWAInstallButton({ variant = 'header', onInstalled }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, platform, platformLabel, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [activeTab, setActiveTab] = useState<PlatformTab>(() => mapPlatformToTab(platform));

  if (isInstalled) {
    return null;
  }

  const handleOpen = async () => {
    setActiveTab(mapPlatformToTab(platform));
    if (isInstallable) {
      const result = await install();
      if (result === 'accepted') {
        onInstalled?.();
        return;
      }
      if (result === 'dismissed') return;
    }
    setShowGuide(true);
  };

  const detectedTab = mapPlatformToTab(platform);

  return (
    <>
      {variant === 'sidebar' ? (
        <button
          type="button"
          onClick={() => void handleOpen()}
          className="glass-chip glass-shine w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-[#E6E4F2] text-xs font-medium whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF455E]"
        >
          <Download className="w-3.5 h-3.5 shrink-0 text-[#FF8596]" />
          <span>Install App</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void handleOpen()}
          aria-label="Install Cadence app"
          className="glass-chip glass-shine inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-white text-xs font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF455E]"
        >
          <Download className="w-3.5 h-3.5 shrink-0 text-[#FF8596]" />
          <span className="hidden sm:inline">Install App</span>
        </button>
      )}

      {showGuide &&
        createPortal(
          <div
            className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/68 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-guide-title"
          >
          <div className="w-full max-w-lg rounded-3xl glass-card-strong p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <CadenceLogo className="w-11 h-11 shrink-0 shadow-lg rounded-[12px]" />
                <div className="min-w-0">
                  <h2 id="install-guide-title" className="font-display text-lg font-bold text-white">
                    Install Cadence Everywhere
                  </h2>
                  <p className="text-xs text-[#B4B0D0] truncate">
                    Works offline as a native-style app on {platformLabel} and all devices
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="p-1.5 rounded-xl text-[#B4B0D0] hover:text-white hover:bg-white/[0.1]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Platform selector tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5" role="tablist" aria-label="Choose your platform">
              {PLATFORM_TABS.map(({ id, label, icon: Icon }) => {
                const selected = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTab(id)}
                    className={`flex flex-col items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-2xl text-[11px] font-semibold transition-colors ${
                      selected
                        ? 'bg-[#FF455E] text-white shadow-[0_6px_18px_rgba(255,69,94,0.34)]'
                        : 'glass-chip glass-shine text-[#D6D2EC] hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="truncate max-w-full">{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Platform instructions card */}
            <div className="rounded-2xl glass-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white">
                  {activeTab === 'desktop' && 'Windows, Linux & ChromeOS'}
                  {activeTab === 'macos' && 'macOS (Safari, Chrome, Edge, Brave)'}
                  {activeTab === 'android' && 'Android Phones & Tablets'}
                  {activeTab === 'ios' && 'iPhone & iPad (Safari)'}
                </span>
                {activeTab === detectedTab && (
                  <span className="text-[10px] font-semibold text-[#FF8596] uppercase tracking-wider">
                    This device
                  </span>
                )}
              </div>

              {activeTab === 'desktop' && (
                <ol className="space-y-2 text-xs leading-relaxed list-decimal list-inside text-[#D6D2EC]">
                  <li>Open Cadence in <strong className="text-white">Chrome, Edge, or Brave</strong>.</li>
                  <li>Click the <strong className="text-white">Install</strong> icon in the address bar (or menu <strong className="text-white">⋮</strong> → <strong className="text-white">Install Cadence</strong>).</li>
                  <li>Launch from your taskbar, Start menu, or app launcher — you can even open local audio files directly with Cadence.</li>
                </ol>
              )}

              {activeTab === 'macos' && (
                <ol className="space-y-2 text-xs leading-relaxed list-decimal list-inside text-[#D6D2EC]">
                  <li>In <strong className="text-white">Safari</strong>, click <strong className="text-white">File → Add to Dock</strong>.</li>
                  <li>Or in <strong className="text-white">Chrome / Edge / Brave</strong>, click the <strong className="text-white">Install</strong> icon in the address bar.</li>
                  <li>Enjoy Control Center now-playing info, Mac media keys, and Spotlight launch.</li>
                </ol>
              )}

              {activeTab === 'android' && (
                <ol className="space-y-2 text-xs leading-relaxed list-decimal list-inside text-[#D6D2EC]">
                  <li>Open Cadence in <strong className="text-white">Chrome, Edge, or Samsung Internet</strong>.</li>
                  <li>Tap the menu (<strong className="text-white">⋮</strong>) and choose <strong className="text-white">Install app</strong> or <strong className="text-white">Add to Home screen</strong>.</li>
                  <li>Launch full-screen with home-screen quick shortcuts and notification shade controls.</li>
                </ol>
              )}

              {activeTab === 'ios' && (
                <ol className="space-y-2 text-xs leading-relaxed list-decimal list-inside text-[#D6D2EC]">
                  <li className="inline-flex items-center gap-1 flex-wrap">
                    <span>Tap the</span>
                    <Share className="w-3.5 h-3.5 text-[#FF8596] inline" />
                    <strong className="text-white">Share</strong>
                    <span>button in Safari&apos;s toolbar.</span>
                  </li>
                  <li>Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.</li>
                  <li>Tap <strong className="text-white">Add</strong> to launch edge-to-edge with Lock Screen playback controls.</li>
                </ol>
              )}
            </div>

            {/* Cross-platform capabilities summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-[#C8C4E0]">
              {[
                'Offline playback & saved library',
                'Lock screen & headphone media keys',
                'Custom fonts & all audio formats',
                'OS app shortcuts & audio file launch',
              ].map((item) => (
                <div key={item} className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-5 py-2 rounded-xl bg-[#FF455E] hover:bg-[#FF5B71] text-white text-xs font-semibold transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        </div>,
          document.body
        )}
    </>
  );
}
