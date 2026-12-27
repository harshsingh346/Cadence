import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Power, RotateCcw, Save, Trash2 } from 'lucide-react';
import { EQ_FREQUENCY_LABELS, type EqPreset, type EqState } from '../types/music';
import type { AudioEngine } from '../utils/audioEngine';
import { BUILTIN_EQ_PRESETS, buildEqCurvePath } from '../utils/musicLogic';

interface EqualizerViewProps {
  eqState: EqState;
  isPlaying: boolean;
  audioEngineRef: React.RefObject<AudioEngine | null>;
  onToggleEnabled: () => void;
  onGainChange: (bandIndex: number, gainDb: number) => void;
  onPreampChange: (preampDb: number) => void;
  onSelectPreset: (preset: EqPreset) => void;
  onSaveCustomPreset: (name: string) => void;
  onDeleteCustomPreset: (presetId: string) => void;
  onResetFlat: () => void;
}

export function EqualizerView({
  eqState,
  isPlaying,
  audioEngineRef,
  onToggleEnabled,
  onGainChange,
  onPreampChange,
  onSelectPreset,
  onSaveCustomPreset,
  onDeleteCustomPreset,
  onResetFlat,
}: EqualizerViewProps) {
  const [presetName, setPresetName] = useState('');
  const [showSaveForm, setShowSaveForm] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const effectiveGains = eqState.enabled ? eqState.gains : eqState.gains.map(() => 0);
  const curve = buildEqCurvePath(effectiveGains, 680, 148, 22, 18);
  const allPresets = [...BUILTIN_EQ_PRESETS, ...eqState.customPresets];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const data = new Uint8Array(new ArrayBuffer(128));
    let phase = 0;

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const engine = audioEngineRef.current;
      const live = isPlaying && engine ? engine.getFrequencyData(data) : false;
      phase += isPlaying ? 0.06 : 0;

      const bars = 48;
      const gap = 4;
      const barW = (w - gap * (bars - 1)) / bars;

      for (let i = 0; i < bars; i++) {
        let val = 0.06;
        if (live) {
          const bin = Math.min(data.length - 1, Math.floor((i / bars) * 64));
          val = Math.max(0.06, data[bin] / 255);
        } else if (isPlaying) {
          const bandIdx = Math.min(9, Math.floor((i / bars) * 10));
          const boost = (effectiveGains[bandIdx] + 12) / 24;
          val = 0.16 + boost * 0.45 * Math.abs(Math.sin(phase + i * 0.3));
        } else {
          const bandIdx = Math.min(9, Math.floor((i / bars) * 10));
          val = 0.08 + ((effectiveGains[bandIdx] + 12) / 24) * 0.12;
        }

        const barH = Math.max(4, val * (h - 10));
        const x = i * (barW + gap);
        const y = h - barH;
        const isNoir = document.documentElement.dataset.theme === 'noir-green';
        const grad = ctx.createLinearGradient(0, y, 0, h);
        if (isNoir) {
          grad.addColorStop(0, eqState.enabled ? 'rgba(34,197,94,0.72)' : 'rgba(134,239,172,0.28)');
          grad.addColorStop(1, eqState.enabled ? 'rgba(5,150,105,0.16)' : 'rgba(16,185,129,0.06)');
        } else {
          grad.addColorStop(0, eqState.enabled ? 'rgba(255,69,94,0.68)' : 'rgba(148,143,178,0.35)');
          grad.addColorStop(1, eqState.enabled ? 'rgba(124,58,237,0.18)' : 'rgba(148,143,178,0.08)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(x, y, barW, barH, 3);
        ctx.fill();
      }

      if (isPlaying) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    render();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isPlaying, audioEngineRef, effectiveGains, eqState.enabled]);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = presetName.trim();
    if (!trimmed) return;
    onSaveCustomPreset(trimmed);
    setPresetName('');
    setShowSaveForm(false);
  };

  return (
    <div className="space-y-6 pb-4">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#9D98BC]">
          10-band Web Audio equalizer · Real-time response for built-in and imported audio
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onResetFlat}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-xs font-medium text-[#E6E4F2] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={() => setShowSaveForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-xs font-medium text-[#E6E4F2] transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Preset</span>
          </button>
          <button
            type="button"
            onClick={onToggleEnabled}
            aria-pressed={eqState.enabled}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
              eqState.enabled
                ? 'bg-[#FF455E] text-white'
                : 'bg-white/[0.08] text-[#9D98BC] hover:text-white'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{eqState.enabled ? 'EQ On' : 'EQ Off'}</span>
          </button>
        </div>
      </div>

      {/* Inline Save Custom Preset Form */}
      {showSaveForm && (
        <form
          onSubmit={handleSave}
          className="glass-card glass-shine rounded-2xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
        >
          <label htmlFor="custom-preset-name" className="sr-only">
            Preset name
          </label>
          <input
            id="custom-preset-name"
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder="Custom preset name (e.g. Studio Headphones)"
            autoFocus
            className="flex-1 rounded-xl bg-[#110E24] border border-white/[0.1] px-3.5 py-2 text-sm text-white placeholder-[#7D789C] focus:outline-none focus:border-[#FF455E]"
          />
          <button
            type="submit"
            disabled={!presetName.trim()}
            className="px-4 py-2 rounded-xl bg-[#FF455E] hover:bg-[#FF5B71] text-white text-xs font-semibold disabled:opacity-40"
          >
            Save
          </button>
        </form>
      )}

      {/* Frequency Curve + Live Spectrum Visualizer */}
      <div className="glass-card glass-shine rounded-3xl p-5 relative overflow-hidden">
        <div className="relative h-[160px] w-full flex items-stretch gap-3">
          {/* Vertical dB axis labels */}
          <div className="flex flex-col justify-between py-2.5 font-mono text-[10px] text-[#7D789C] tabular-nums shrink-0 w-9 text-right select-none">
            <span>+12 dB</span>
            <span>0 dB</span>
            <span>-12 dB</span>
          </div>

          <div className="relative flex-1 h-full">
            {/* Live FFT spectrum canvas underneath */}
            <canvas
              ref={canvasRef}
              width={680}
              height={148}
              data-testid="eq-spectrum-canvas"
              className="absolute inset-0 w-full h-full opacity-80"
              aria-hidden="true"
            />

            {/* SVG Frequency Response Curve */}
            <svg
              viewBox="0 0 680 148"
              className="relative z-10 w-full h-full overflow-visible"
              role="img"
              aria-label="Equalizer frequency response curve"
            >
              <defs>
                <linearGradient id="eq-area-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    className={`eq-area-stop-1 ${eqState.enabled ? 'eq-enabled' : ''}`}
                    offset="0%"
                    stopColor={eqState.enabled ? '#FF455E' : '#9D98BC'}
                    stopOpacity="0.32"
                  />
                  <stop
                    className={`eq-area-stop-2 ${eqState.enabled ? 'eq-enabled' : ''}`}
                    offset="100%"
                    stopColor={eqState.enabled ? '#7C3AED' : '#9D98BC'}
                    stopOpacity="0"
                  />
                </linearGradient>
              </defs>
              <line x1="22" y1="74" x2="658" y2="74" stroke="rgba(255,255,255,0.12)" strokeDasharray="4 4" />
              <line x1="22" y1="18" x2="658" y2="18" stroke="rgba(255,255,255,0.05)" />
              <line x1="22" y1="130" x2="658" y2="130" stroke="rgba(255,255,255,0.05)" />
              <path d={curve.areaPath} fill="url(#eq-area-fill)" />
              <path
                className={`eq-curve-stroke ${eqState.enabled ? 'eq-enabled' : ''}`}
                d={curve.path}
                fill="none"
                stroke={eqState.enabled ? '#FF455E' : '#8E89AD'}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              {curve.points.map((pt, i) => (
                <circle
                  className={`eq-curve-dot ${eqState.enabled ? 'eq-enabled' : ''}`}
                  key={EQ_FREQUENCY_LABELS[i]}
                  cx={pt.x}
                  cy={pt.y}
                  r="4.2"
                  fill="#FFFFFF"
                  stroke={eqState.enabled ? '#FF455E' : '#8E89AD'}
                  strokeWidth="2"
                />
              ))}
            </svg>
          </div>
        </div>
      </div>

      {/* Presets Strip */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold text-[#9D98BC]">Presets</h3>
        <div className="flex flex-wrap gap-2">
          {allPresets.map((preset) => {
            const isActive = eqState.activePresetId === preset.id;
            return (
              <div key={preset.id} className="inline-flex items-center">
                <button
                  type="button"
                  onClick={() => onSelectPreset(preset)}
                  aria-pressed={isActive}
                  className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-[#FF455E] text-white shadow-[0_6px_18px_rgba(255,69,94,0.36)]'
                      : 'glass-chip glass-shine text-[#D6D2EC] hover:text-white'
                  } ${preset.isCustom ? 'rounded-r-none pr-2' : ''}`}
                >
                  {preset.name}
                </button>
                {preset.isCustom && (
                  <button
                    type="button"
                    onClick={() => onDeleteCustomPreset(preset.id)}
                    aria-label={`Delete custom preset ${preset.name}`}
                    className={`px-2 py-2 rounded-r-xl text-xs transition-colors ${
                      isActive
                        ? 'bg-[#E0354D] text-white'
                        : 'bg-[#1C1835] text-[#8E89AD] hover:text-[#FF6B81] border-l border-white/[0.08]'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 10-Band Vertical Sliders + Preamp */}
      <div className="glass-card glass-shine rounded-3xl p-5 overflow-x-auto">
        <div className="flex items-start justify-between gap-2 min-w-[540px]">
          {/* Preamp */}
          <div className="flex flex-col items-center pr-4 mr-2 border-r border-white/[0.08] shrink-0">
            <span className="font-mono text-[11px] tabular-nums text-[#FF8596] mb-3">
              {eqState.preamp > 0 ? `+${eqState.preamp.toFixed(1)}` : eqState.preamp.toFixed(1)}
            </span>
            <input
              type="range"
              min={-6}
              max={6}
              step={0.5}
              value={eqState.preamp}
              onChange={(e) => onPreampChange(Number(e.target.value))}
              aria-label="Preamp gain in decibels"
              className="eq-slider"
            />
            <span className="font-mono text-[11px] text-[#9D98BC] mt-3">Preamp</span>
          </div>

          {/* 10 Frequency Bands */}
          {eqState.gains.map((gain, idx) => (
            <div key={EQ_FREQUENCY_LABELS[idx]} className="flex flex-col items-center flex-1">
              <span
                className={`font-mono text-[11px] tabular-nums mb-3 ${
                  Math.abs(gain) > 0.1 && eqState.enabled ? 'text-white' : 'text-[#8E89AD]'
                }`}
              >
                {gain > 0 ? `+${gain.toFixed(0)}` : gain.toFixed(0)}
              </span>
              <input
                type="range"
                min={-12}
                max={12}
                step={0.5}
                value={gain}
                onChange={(e) => onGainChange(idx, Number(e.target.value))}
                aria-label={`${EQ_FREQUENCY_LABELS[idx]} Hz band gain`}
                className="eq-slider"
              />
              <span className="font-mono text-[11px] text-[#9D98BC] mt-3">
                {EQ_FREQUENCY_LABELS[idx]}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
