import { useState, type FormEvent } from 'react';
import { Moon, Pause, Play, Plus, RotateCcw, Volume2 } from 'lucide-react';
import type { SleepTimerState } from '../types/music';
import { formatSleepCountdown } from '../utils/musicLogic';

interface SleepTimerViewProps {
  timer: SleepTimerState;
  onStartDuration: (minutes: number) => void;
  onStartEndOfTrack: () => void;
  onTogglePause: () => void;
  onAddFiveMinutes: () => void;
  onCancel: () => void;
  onToggleFadeOut: () => void;
}

const PRESET_MINUTES = [5, 10, 15, 30, 45, 60];

export function SleepTimerView({
  timer,
  onStartDuration,
  onStartEndOfTrack,
  onTogglePause,
  onAddFiveMinutes,
  onCancel,
  onToggleFadeOut,
}: SleepTimerViewProps) {
  const [customMinutes, setCustomMinutes] = useState('20');
  const [error, setError] = useState('');

  const radius = 92;
  const circumference = 2 * Math.PI * radius;
  const progress =
    timer.active && timer.mode === 'duration' && timer.totalSeconds > 0
      ? Math.max(0, Math.min(1, timer.remainingSeconds / timer.totalSeconds))
      : timer.active
      ? 1
      : 0;
  const strokeOffset = circumference * (1 - progress);

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    const mins = Number(customMinutes);
    if (!Number.isFinite(mins) || mins < 1 || mins > 480) {
      setError('Enter a duration between 1 and 480 minutes.');
      return;
    }
    setError('');
    onStartDuration(Math.round(mins));
  };

  return (
    <div className="space-y-6 pb-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Countdown Dial */}
        <section className="lg:col-span-6 glass-card glass-shine rounded-3xl p-8 flex flex-col items-center justify-center text-center">
          <div className="relative w-56 h-56 flex items-center justify-center">
            <svg viewBox="0 0 220 220" className="w-full h-full -rotate-90" aria-hidden="true">
              <circle
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="10"
              />
              <circle
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke="#FF455E"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="sleep-dial-stroke transition-[stroke-dashoffset] duration-300"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center px-6">
              <Moon
                className={`w-6 h-6 mb-2 ${timer.active ? 'text-[#FF455E]' : 'text-[#8E89AD]'}`}
              />
              {timer.active ? (
                <>
                  <span
                    className="font-mono text-3xl font-semibold text-white tabular-nums"
                    data-testid="sleep-timer-readout"
                  >
                    {timer.mode === 'end-of-track'
                      ? 'Track End'
                      : formatSleepCountdown(timer.remainingSeconds)}
                  </span>
                  <span className="text-xs text-[#9D98BC] mt-1.5">
                    {timer.paused
                      ? 'Paused'
                      : timer.mode === 'end-of-track'
                      ? 'Stops when song ends'
                      : timer.fadeOut && timer.remainingSeconds <= timer.fadeDurationSeconds
                      ? 'Fading out gently...'
                      : 'Playback will stop'}
                  </span>
                </>
              ) : (
                <>
                  <span className="font-display text-2xl font-bold text-white">Timer Off</span>
                  <span className="text-xs text-[#9D98BC] mt-1">Select a duration to begin</span>
                </>
              )}
            </div>
          </div>

          {timer.active && (
            <div className="flex flex-wrap items-center justify-center gap-2.5 mt-6">
              {timer.mode === 'duration' && (
                <>
                  <button
                    type="button"
                    onClick={onTogglePause}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/[0.09] hover:bg-white/[0.15] text-xs font-semibold text-white transition-colors"
                  >
                    {timer.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    <span>{timer.paused ? 'Resume' : 'Pause'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onAddFiveMinutes}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/[0.09] hover:bg-white/[0.15] text-xs font-semibold text-white transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>5 min</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF455E]/15 hover:bg-[#FF455E] text-xs font-semibold text-[#FF8596] hover:text-white transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Cancel Timer</span>
              </button>
            </div>
          )}
        </section>

        {/* Presets & Options */}
        <section className="lg:col-span-6 glass-card glass-shine rounded-3xl p-6 space-y-6">
          <div>
            <h2 className="font-display text-lg font-bold text-white mb-1">Quick Presets</h2>
            <p className="text-xs text-[#9D98BC] mb-4">
              Automatically pause music after you drift off.
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {PRESET_MINUTES.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => onStartDuration(mins)}
                  className="sleep-preset-chip glass-chip glass-shine py-3 px-3 rounded-2xl text-sm font-semibold text-white transition-all tabular-nums"
                >
                  {mins} min
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onStartEndOfTrack}
              className={`mt-2.5 w-full py-2.5 rounded-2xl border text-xs font-semibold transition-colors ${
                timer.active && timer.mode === 'end-of-track'
                  ? 'bg-[#FF455E] border-[#FF455E] text-white'
                  : 'bg-white/[0.05] border-white/[0.1] hover:bg-white/[0.1] text-[#E6E4F2]'
              }`}
            >
              Stop at end of current track
            </button>
          </div>

          <form onSubmit={handleCustomSubmit} className="pt-4 border-t border-white/[0.07] space-y-2">
            <label htmlFor="custom-sleep-minutes" className="block text-xs font-semibold text-[#C8C4E0]">
              Custom duration (minutes)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="custom-sleep-minutes"
                type="number"
                min={1}
                max={480}
                value={customMinutes}
                onChange={(e) => {
                  setCustomMinutes(e.target.value);
                  if (error) setError('');
                }}
                className="flex-1 rounded-xl bg-[#100D22] border border-white/[0.1] px-3.5 py-2.5 text-sm font-mono text-white tabular-nums focus:outline-none focus:border-[#FF455E]"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-white text-[#120F24] hover:bg-[#F4F3FA] text-xs font-bold transition-colors whitespace-nowrap"
              >
                Start
              </button>
            </div>
            {error && <p className="text-xs text-[#FF7B8E]">{error}</p>}
          </form>

          <div className="pt-4 border-t border-white/[0.07] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Volume2 className="w-4 h-4 text-[#9D98BC] shrink-0" />
              <div>
                <div className="text-xs font-semibold text-white">Gentle audio fade-out</div>
                <div className="text-[11px] text-[#8E89AD]">
                  Softly lowers volume over the final 15 seconds
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={timer.fadeOut}
              aria-label="Toggle gentle audio fade-out"
              onClick={onToggleFadeOut}
              className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                timer.fadeOut ? 'bg-[#FF455E]' : 'bg-white/[0.15]'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-white shadow transform transition-transform mt-0.5 ${
                  timer.fadeOut ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
