import { useEffect } from 'react';
import roadImg from '../assets/truck-anim/road.jpg';
import truckImg from '../assets/truck-anim/truck.png';

const MAX_DURATION_MS = 5000;

function createAudioCtx() {
  return new (window.AudioContext || window.webkitAudioContext)();
}

function playHorn(ctx, when = 0) {
  const start = ctx.currentTime + when;
  // Classic dual-tone truck horn
  const tones = [320, 390];
  tones.forEach((freq, index) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, start);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.22, start + 0.04);
    gain.gain.setValueAtTime(0.2, start + 0.28);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.55 + index * 0.02);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.6);
  });
}

function playSwish(ctx, when = 0) {
  const start = ctx.currentTime + when;
  const duration = 0.55;
  const sampleRate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, Math.floor(sampleRate * duration), sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) {
    const t = i / sampleRate;
    const envelope = Math.exp(-t * 5) * (1 - t / duration);
    data[i] = (Math.random() * 2 - 1) * envelope * 0.28;
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(850, start);
  filter.frequency.exponentialRampToValueAtTime(1700, start + duration);
  filter.Q.value = 0.65;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.42, start + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(start);
  noise.stop(start + duration + 0.05);
}

function playSaveSounds() {
  try {
    const ctx = createAudioCtx();
    playHorn(ctx, 0);
    playSwish(ctx, 0.12);
    // Soft exit whoosh as the truck fades (~3.1s into a 5s anim)
    playSwish(ctx, 3.05);
    setTimeout(() => ctx.close().catch(() => {}), 4200);
  } catch {
    /* audio optional */
  }
}

export default function TruckSaveAnimation({ open, onDone, durationMs = MAX_DURATION_MS }) {
  const cappedMs = Math.min(Math.max(Number(durationMs) || MAX_DURATION_MS, 1200), MAX_DURATION_MS);

  useEffect(() => {
    if (!open) return undefined;
    playSaveSounds();
    const t = setTimeout(() => onDone?.(), cappedMs);
    return () => clearTimeout(t);
  }, [open, onDone, cappedMs]);

  if (!open) return null;

  return (
    <div className="truck-anim-overlay" role="status" aria-live="polite">
      <div className="truck-anim-stage">
        <img className="truck-road-photo" src={roadImg} alt="" draggable={false} />
        <div className="truck-haze" />
        <div className="truck-runner" aria-hidden="true">
          <span className="truck-shadow" />
          <img className="truck-photo" src={truckImg} alt="SAI ASHOK truck rear" draggable={false} />
        </div>
        <p className="truck-caption">Saved — SAI ASHOK TRANSPORT</p>
      </div>
    </div>
  );
}
