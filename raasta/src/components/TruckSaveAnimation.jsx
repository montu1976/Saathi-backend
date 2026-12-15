import { useEffect } from 'react';
import roadImg from '../assets/truck-anim/road.jpg';
import truckImg from '../assets/truck-anim/truck.png';

function playSwish(at = 0) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const start = ctx.currentTime + at;
    const duration = 0.62;
    const sampleRate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, sampleRate * duration, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      const t = i / sampleRate;
      const envelope = Math.exp(-t * 4.8) * (1 - t / duration);
      data[i] = (Math.random() * 2 - 1) * envelope * 0.3;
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
    gain.gain.exponentialRampToValueAtTime(0.46, start + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(start);
    noise.stop(start + duration + 0.05);
    setTimeout(() => ctx.close().catch(() => {}), Math.ceil((at + duration + 0.4) * 1000));
  } catch {
    /* audio optional */
  }
}

export default function TruckSaveAnimation({ open, onDone, durationMs = 5000 }) {
  useEffect(() => {
    if (!open) return undefined;
    playSwish(0);
    // Soft second whoosh as the truck fades into the distance
    const whoosh = setTimeout(() => playSwish(0), Math.max(2600, durationMs * 0.62));
    const t = setTimeout(() => onDone?.(), durationMs);
    return () => {
      clearTimeout(whoosh);
      clearTimeout(t);
    };
  }, [open, onDone, durationMs]);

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
