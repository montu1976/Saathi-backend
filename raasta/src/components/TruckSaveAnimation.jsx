import { useEffect } from 'react';
import SaiAshokTruck from './SaiAshokTruck';

function playSwish() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const duration = 0.45;
    const sampleRate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, sampleRate * duration, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      const t = i / sampleRate;
      const envelope = Math.exp(-t * 6) * (1 - t / duration);
      data[i] = (Math.random() * 2 - 1) * envelope * 0.35;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1200;
    filter.Q.value = 0.7;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.5, ctx.currentTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
    noise.stop(ctx.currentTime + duration + 0.05);
    setTimeout(() => ctx.close().catch(() => {}), 800);
  } catch {
    /* audio optional */
  }
}

export default function TruckSaveAnimation({ open, onDone, durationMs = 2800 }) {
  useEffect(() => {
    if (!open) return undefined;
    playSwish();
    const t = setTimeout(() => onDone?.(), durationMs);
    return () => clearTimeout(t);
  }, [open, onDone, durationMs]);

  if (!open) return null;

  return (
    <div className="truck-anim-overlay" role="status" aria-live="polite">
      <div className="truck-anim-stage">
        <div className="truck-road">
          <div className="truck-road-line" />
        </div>
        <div className="truck-runner">
          <SaiAshokTruck className="truck-svg" />
        </div>
        <p className="truck-caption">Saved — SAI ASHOK TRANSPORT</p>
      </div>
    </div>
  );
}
