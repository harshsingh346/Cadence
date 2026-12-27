import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { THEMES, getThemeDefinition, type AppTheme } from '../utils/themes';

interface ThemePickerProps {
  theme: AppTheme;
  onSelectTheme: (next: AppTheme) => void;
}

export function ThemePicker({ theme, onSelectTheme }: ThemePickerProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; right: number }>({ top: 64, right: 20 });
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const activeDef = getThemeDefinition(theme);

  const updatePosition = () => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    setCoords({
      top: Math.round(rect.bottom + 8),
      right: Math.max(12, Math.round(window.innerWidth - rect.right)),
    });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (
        target &&
        !buttonRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onResize = () => updatePosition();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('resize', onResize);
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        data-testid="theme-toggle-button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Change theme (current: ${activeDef.label})`}
        title={`Theme: ${activeDef.label}`}
        onClick={() => {
          updatePosition();
          setOpen((v) => !v);
        }}
        className="glass-chip glass-shine inline-flex items-center gap-1.5 p-2 sm:px-3 sm:py-2 rounded-xl text-white text-xs font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF455E]"
      >
        <span
          aria-hidden="true"
          className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/25"
          style={{
            background: activeDef.isNoir
              ? `linear-gradient(135deg, ${activeDef.swatchPrimary} 0%, ${activeDef.swatchPrimary} 52%, ${activeDef.swatchAccent} 52%, ${activeDef.swatchAccent} 100%)`
              : `linear-gradient(135deg, #FF455E 0%, #D946EF 52%, #38BDF8 100%)`,
          }}
        />
        <span className="hidden md:inline">{activeDef.shortLabel}</span>
        <ChevronDown
          className={`hidden md:inline w-3.5 h-3.5 opacity-70 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label="Choose app theme"
            data-testid="theme-picker-menu"
            style={{ top: coords.top, right: coords.right }}
            className="fixed z-[90] w-64 glass-card-strong rounded-2xl p-2 shadow-2xl"
          >
            <div className="px-2.5 pt-1.5 pb-2 flex items-center justify-between border-b border-white/[0.08] mb-1.5">
              <span className="text-[11px] font-semibold tracking-wider uppercase text-[#9D98BC]">
                App Theme
              </span>
              <span className="text-[10px] font-mono text-[#9D98BC]">70 / 30 blur</span>
            </div>

            <div className="space-y-1">
              {THEMES.map((item) => {
                const isActive = item.id === theme;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isActive}
                    data-testid={`theme-option-${item.id}`}
                    onClick={() => {
                      onSelectTheme(item.id);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-left transition-all ${
                      isActive
                        ? 'glass-row-active text-white'
                        : 'hover:bg-white/[0.08] text-white/85'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="w-6 h-6 rounded-full shrink-0 border border-white/25 shadow-inner"
                      style={{
                        background: item.isNoir
                          ? `linear-gradient(135deg, ${item.swatchPrimary} 0%, ${item.swatchPrimary} 55%, ${item.swatchAccent} 55%, ${item.swatchAccent} 100%)`
                          : `linear-gradient(135deg, #FF455E 0%, #D946EF 50%, #38BDF8 100%)`,
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-white truncate">
                        {item.label}
                      </div>
                      <div className="text-[10px] text-[#9D98BC] truncate">
                        {item.description}
                      </div>
                    </div>
                    {isActive && (
                      <Check
                        className="w-4 h-4 shrink-0"
                        style={{ color: item.swatchAccent }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
