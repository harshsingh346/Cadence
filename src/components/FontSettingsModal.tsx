import { useRef, useState } from 'react';
import { Check, RotateCcw, Trash2, Type, Upload, X } from 'lucide-react';
import {
  ACCEPTED_FONT_ATTR,
  FONT_PRESETS,
  UNIVERSAL_SCRIPT_FALLBACK,
  isSupportedFontFile,
  type CustomFontEntry,
  type FontPreference,
} from '../utils/fontManager';
import { formatFileSize } from '../utils/musicLogic';

interface FontSettingsModalProps {
  isOpen: boolean;
  preference: FontPreference;
  customFonts: CustomFontEntry[];
  onClose: () => void;
  onSelectPreset: (presetId: string) => void;
  onSelectCustomFont: (font: CustomFontEntry) => void;
  onUploadCustomFont: (file: File) => Promise<void>;
  onDeleteCustomFont: (id: string) => void;
  onReset: () => void;
}

export function FontSettingsModal({
  isOpen,
  preference,
  customFonts,
  onClose,
  onSelectPreset,
  onSelectCustomFont,
  onUploadCustomFont,
  onDeleteCustomFont,
  onReset,
}: FontSettingsModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleFile = async (file: File | null) => {
    if (!file) return;
    if (!isSupportedFontFile(file)) {
      setError('Please select a valid .ttf, .otf, .woff, or .woff2 font file.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await onUploadCustomFont(file);
    } catch {
      setError('Could not load that font file. Try another .ttf, .otf, .woff, or .woff2 file.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="font-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-3xl glass-card-strong overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-6 py-5 border-b border-white/[0.1] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#FF455E] to-[#7C3AED] flex items-center justify-center shrink-0 shadow-lg">
              <Type className="w-5 h-5 text-white" />
            </span>
            <div className="min-w-0">
              <h2 id="font-modal-title" className="font-display text-lg font-bold text-white">
                Fonts & Typography
              </h2>
              <p className="text-xs text-[#B4B0D0] truncate">
                Full multi-script support plus custom .ttf, .otf, .woff & .woff2 fonts
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close font settings"
            className="p-2 rounded-xl text-[#B4B0D0] hover:text-white hover:bg-white/[0.1] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Live multi-script preview */}
          <div className="rounded-2xl glass-card glass-shine p-4 space-y-1.5">
            <p className="text-[11px] font-medium text-[#9D98BC] uppercase tracking-wider">
              Live Preview · All Scripts
            </p>
            <p className="font-display text-xl font-bold text-white leading-snug">
              Afterglow Avenue — Midnight Echoes
            </p>
            <p className="text-sm text-[#D6D2EC] leading-relaxed">
              English · 日本語 · 한국어 · 中文 · العربية · हिन्दी · বাংলা · עברית · ไทย · Кириллица · Ελληνικά
            </p>
          </div>

          {/* Upload custom font */}
          <div className="rounded-2xl glass-card glass-shine border-dashed p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-white">Use Any Custom Font File</h3>
              <p className="text-xs text-[#B4B0D0] mt-0.5">
                Import .ttf, .otf, .woff, or .woff2 fonts — saved locally on your device.
              </p>
              {error && <p className="text-xs text-[#FF8596] mt-1.5">{error}</p>}
            </div>
            <div className="shrink-0">
              <input
                ref={inputRef}
                type="file"
                accept={ACCEPTED_FONT_ATTR}
                data-testid="custom-font-input"
                className="sr-only"
                onChange={(e) => {
                  void handleFile(e.target.files?.[0] ?? null);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                disabled={loading}
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF455E] hover:bg-[#FF5B71] text-white text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-60"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{loading ? 'Loading...' : 'Upload Font'}</span>
              </button>
            </div>
          </div>

          {/* Custom uploaded fonts list */}
          {customFonts.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold text-[#B4B0D0]">Your Uploaded Fonts</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {customFonts.map((font) => {
                  const isActive = preference.isCustom && preference.activeId === font.id;
                  return (
                    <div
                      key={font.id}
                      className={`glass-card glass-shine rounded-2xl p-3 flex items-center justify-between gap-2 ${
                        isActive ? '!border-[#FF455E]/70 !bg-[#FF455E]/15' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectCustomFont(font)}
                        className="flex-1 text-left min-w-0 relative z-10"
                      >
                        <div
                          className="text-sm font-bold text-white truncate"
                          style={{
                            fontFamily: `"${font.familyName}", ${UNIVERSAL_SCRIPT_FALLBACK}`,
                          }}
                        >
                          {font.name}
                        </div>
                        <div className="text-[11px] text-[#9D98BC] truncate">
                          {font.fileName} · {formatFileSize(font.fileSize)}
                        </div>
                      </button>
                      <div className="flex items-center gap-1 shrink-0 relative z-10">
                        {isActive && <Check className="w-4 h-4 text-[#FF8596]" />}
                        <button
                          type="button"
                          onClick={() => onDeleteCustomFont(font.id)}
                          aria-label={`Delete custom font ${font.name}`}
                          className="p-1.5 rounded-lg text-[#9D98BC] hover:text-[#FF8596] hover:bg-white/[0.08] transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Built-in font presets */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-[#B4B0D0]">Built-in Font Families</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {FONT_PRESETS.map((preset) => {
                const isActive = !preference.isCustom && preference.activeId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectPreset(preset.id)}
                    aria-pressed={isActive}
                    className={`glass-card glass-shine glass-card-lift rounded-2xl p-3.5 text-left flex flex-col justify-between gap-2 ${
                      isActive ? '!border-[#FF455E]/75 !bg-[#FF455E]/14' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 relative z-10">
                      <span
                        className="text-sm font-bold text-white leading-tight"
                        style={{
                          fontFamily: `${preset.displayFamily}, ${UNIVERSAL_SCRIPT_FALLBACK}`,
                        }}
                      >
                        {preset.label}
                      </span>
                      {isActive && <Check className="w-4 h-4 text-[#FF8596] shrink-0" />}
                    </div>
                    <div className="space-y-0.5 relative z-10">
                      <p
                        className="text-xs text-[#D6D2EC] truncate"
                        style={{
                          fontFamily: `${preset.sansFamily}, ${UNIVERSAL_SCRIPT_FALLBACK}`,
                        }}
                      >
                        {preset.previewSample}
                      </p>
                      <p className="text-[10px] text-[#9D98BC] truncate">{preset.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-white/[0.1] shrink-0">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-chip text-xs font-medium text-[#E6E4F2]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Default</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#FF455E] hover:bg-[#FF5B71] text-white text-xs font-semibold transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
