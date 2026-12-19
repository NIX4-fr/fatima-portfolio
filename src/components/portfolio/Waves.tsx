import { cn } from "@/lib/utils";

function sinePath(period: number, amplitude: number, total: number, mid: number) {
  let d = `M0 ${mid} Q ${period / 4} ${mid - amplitude} ${period / 2} ${mid}`;
  for (let x = period; x <= total; x += period / 2) d += ` T ${x} ${mid}`;
  return d;
}

const waves = [
  { period: 400, amplitude: 34, color: "text-cyan", duration: "14s", opacity: 0.9 },
  { period: 800, amplitude: 22, color: "text-magenta", duration: "22s", opacity: 0.7 },
  { period: 200, amplitude: 14, color: "text-gold", duration: "9s", opacity: 0.6 },
];

/** Travelling sine waves: a nod to the waves and light she teaches. */
export function Waves({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" dir="ltr" className={cn("pointer-events-none relative h-20 w-full overflow-hidden", className)}>
      {waves.map((wave) => (
        <svg
          key={wave.period}
          viewBox="0 0 3200 80"
          preserveAspectRatio="none"
          className={cn("wave-slide absolute left-0 top-0 h-full w-[3200px] fill-none", wave.color)}
          style={{ animationDuration: wave.duration, opacity: wave.opacity }}
        >
          <path d={sinePath(wave.period, wave.amplitude, 3200, 40)} stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ))}
    </div>
  );
}
