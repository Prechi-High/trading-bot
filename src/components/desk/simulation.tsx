import { useEffect, useState } from "react";
import { utcCountdown } from "@/lib/desk/model";

const DOTS = Array.from({ length: 42 }, (_, index) => {
  const x = 8 + index * 9;
  const y = Math.round((46 + Math.sin(index / 3.4) * 18) * 100) / 100;
  const opacity = Math.round((0.18 + (index / 42) * 0.55) * 1000) / 1000;
  return { x, y, opacity };
});

export function SignalWave() {
  return (
    <svg viewBox="0 0 390 92" className="pointer-events-none absolute right-0 bottom-2 hidden h-24 w-80 text-muted sm:block" aria-hidden="true">
      {DOTS.map((dot) => (
        <circle key={dot.x} cx={dot.x} cy={dot.y} r="1.6" fill="currentColor" opacity={dot.opacity} />
      ))}
    </svg>
  );
}

export function Countdown({ className }: { className?: string }) {
  const [label, setLabel] = useState(() => utcCountdown());

  useEffect(() => {
    const paint = () => setLabel(utcCountdown());
    paint();
    const id = window.setInterval(paint, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <p className={className} suppressHydrationWarning>
      {label}
    </p>
  );
}
