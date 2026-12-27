import { useEffect, useRef } from 'react';
import type { AudioEngine } from '../utils/audioEngine';

interface LiveMusicWaveProps {
  isPlaying: boolean;
  audioEngineRef?: React.RefObject<AudioEngine | null>;
  className?: string;
  height?: number;
  variant?: 'ribbon' | 'bars';
  intensity?: number;
}

export function LiveMusicWave({
  isPlaying,
  audioEngineRef,
  className = '',
  height = 56,
  variant = 'ribbon',
  intensity = 1,
}: LiveMusicWaveProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const amplitudeRef = useRef(isPlaying ? 1 : 0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let phase = 0;
    const freqData = new Uint8Array(new ArrayBuffer(128));
    const timeData = new Uint8Array(new ArrayBuffer(128));

    const drawRibbon = (w: number, h: number, ampScale: number, bassEnergy: number) => {
      const centerY = h * 0.56;
      const maxAmp = h * 0.36 * intensity * ampScale;

      const layers = [
        {
          freq: 2.2,
          speed: 1.0,
          amp: 0.95,
          phaseOffset: 0,
          width: 2.2,
          alpha: 0.85,
          glow: 10,
        },
        {
          freq: 3.1,
          speed: -1.35,
          amp: 0.65,
          phaseOffset: 1.8,
          width: 1.6,
          alpha: 0.58,
          glow: 6,
        },
        {
          freq: 1.65,
          speed: 0.72,
          amp: 0.78,
          phaseOffset: 3.4,
          width: 1.35,
          alpha: 0.42,
          glow: 4,
        },
      ];

      const isNoir = document.documentElement.dataset.theme === 'noir-green';
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      if (isNoir) {
        grad.addColorStop(0, 'rgba(16, 185, 129, 0.18)');
        grad.addColorStop(0.24, 'rgba(34, 197, 94, 0.92)');
        grad.addColorStop(0.52, 'rgba(74, 222, 128, 0.95)');
        grad.addColorStop(0.8, 'rgba(16, 185, 129, 0.9)');
        grad.addColorStop(1, 'rgba(5, 150, 105, 0.12)');
      } else {
        grad.addColorStop(0, 'rgba(255, 95, 117, 0.15)');
        grad.addColorStop(0.22, 'rgba(255, 95, 117, 0.92)');
        grad.addColorStop(0.52, 'rgba(217, 70, 239, 0.95)');
        grad.addColorStop(0.8, 'rgba(56, 189, 248, 0.92)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0.12)');
      }

      for (const layer of layers) {
        ctx.save();
        ctx.beginPath();
        const steps = Math.max(64, Math.min(160, Math.floor(w / 6)));

        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const x = t * w;
          // Smooth tapered envelope so waves dissolve cleanly at left & right edges
          const envelope = Math.sin(t * Math.PI);
          const idx = Math.min(timeData.length - 1, Math.floor(t * (timeData.length - 1)));
          const sample = (timeData[idx] - 128) / 128;
          const sine =
            Math.sin(t * Math.PI * 2 * layer.freq + phase * layer.speed + layer.phaseOffset) *
            (0.58 + bassEnergy * 0.65);
          const secondary =
            Math.cos(t * Math.PI * 2 * (layer.freq * 1.9) - phase * 0.8 + layer.phaseOffset) * 0.24;

          const y = centerY + (sine + secondary + sample * 0.9) * maxAmp * layer.amp * envelope;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        ctx.strokeStyle = grad;
        ctx.globalAlpha = layer.alpha * ampScale;
        ctx.lineWidth = layer.width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowColor = isNoir ? '#22C55E' : '#D946EF';
        ctx.shadowBlur = layer.glow * ampScale;
        ctx.stroke();
        ctx.restore();
      }
    };

    const drawBars = (w: number, h: number, ampScale: number) => {
      const count = 28;
      const gap = 3;
      const barW = Math.max(2, (w - gap * (count - 1)) / count);
      const isNoir = document.documentElement.dataset.theme === 'noir-green';
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      if (isNoir) {
        grad.addColorStop(0, '#10B981');
        grad.addColorStop(0.5, '#22C55E');
        grad.addColorStop(1, '#4ADE80');
      } else {
        grad.addColorStop(0, '#FF5F75');
        grad.addColorStop(0.5, '#D946EF');
        grad.addColorStop(1, '#38BDF8');
      }

      ctx.save();
      ctx.fillStyle = grad;
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        const envelope = 0.28 + 0.72 * Math.sin(t * Math.PI);
        const bin = Math.min(freqData.length - 1, Math.floor(t * 44));
        const measured = freqData[bin] / 255;
        const synth = 0.24 + 0.56 * Math.abs(Math.sin(phase * 1.8 + i * 0.42));
        const energy = Math.max(measured * 1.05, synth * 0.72) * envelope * intensity * ampScale;
        const barH = Math.max(2.5, Math.min(h - 4, energy * h * 0.88));
        const x = i * (barW + gap);
        const y = (h - barH) / 2;

        ctx.globalAlpha = 0.35 + 0.65 * ampScale;
        ctx.beginPath();
        ctx.roundRect(x, y, barW, barH, barW / 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    };

    const tick = () => {
      resize();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;

      if (w > 0 && h > 0) {
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        const targetAmp = isPlaying ? 1 : 0;
        amplitudeRef.current += (targetAmp - amplitudeRef.current) * (isPlaying ? 0.14 : 0.08);
        const amp = amplitudeRef.current;

        const engine = audioEngineRef?.current;
        let bassEnergy = 0;
        if (isPlaying && engine) {
          engine.getFrequencyData(freqData);
          engine.getTimeDomainData(timeData);
          let sum = 0;
          for (let i = 0; i < 10; i++) sum += freqData[i];
          bassEnergy = sum / (10 * 255);
        } else {
          timeData.fill(128);
          freqData.fill(0);
        }

        if (isPlaying) {
          phase += 0.055 + bassEnergy * 0.035;
        }

        if (amp > 0.01) {
          if (variant === 'bars') {
            drawBars(w, h, amp);
          } else {
            drawRibbon(w, h, amp, bassEnergy);
          }
        }
        ctx.restore();
      }

      if (isPlaying || amplitudeRef.current > 0.015) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [audioEngineRef, intensity, isPlaying, variant]);

  return (
    <div
      data-testid={`live-music-wave-${variant}`}
      data-active={isPlaying ? 'true' : 'false'}
      aria-hidden="true"
      className={`pointer-events-none select-none transition-opacity duration-500 ${
        isPlaying ? 'opacity-100' : 'opacity-0'
      } ${className}`}
      style={{ height }}
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}
