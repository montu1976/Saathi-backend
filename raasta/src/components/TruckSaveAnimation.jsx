import { useEffect } from 'react';
import roadImg from '../assets/truck-anim/road.jpg';
import truckImg from '../assets/truck-anim/truck.png';

function playSwish() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const duration = 0.55;
    const sampleRate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, sampleRate * duration, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      const t = i / sampleRate;
      const envelope = Math.exp(-t * 5.2) * (1 - t / duration);
      data[i] = (Math.random() * 2 - 1) * envelope * 0.32;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(1600, ctx.currentTime + duration);
    filter.Q.value = 0.65;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.48, ctx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
    noise.stop(ctx.currentTime + duration + 0.05);
    setTimeout(() => ctx.close().catch(() => {}), 900);
  } catch {
    /* audio optional */
  }
}

export default function TruckSaveAnimation({ open, onDone, durationMs = 2600 }) {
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
        <img className="truck-road-photo" src={roadImg} alt="" draggable={false} />
        <div className="truck-haze" />
        <div className="truck-runner">
          <img className="truck-photo" src={truckImg} alt="SAI ASHOK truck" draggable={false} />
        </div>
        <p className="truck-caption">Saved — SAI ASHOK TRANSPORT</p>
      </div>
    </div>
  );
}
