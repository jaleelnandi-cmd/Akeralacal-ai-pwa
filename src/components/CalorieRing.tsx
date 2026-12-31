"use client";

interface CalorieRingProps {
  consumed: number;
  target: number;
}

export function CalorieRing({ consumed, target }: CalorieRingProps) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const ratio = target > 0 ? Math.min(consumed / target, 1) : 0;
  const dashOffset = circumference * (1 - ratio);
  const percent = target > 0 ? Math.min(Math.round((consumed / target) * 100), 100) : 0;

  return (
    <div className="relative flex h-[112px] w-[112px] shrink-0 items-center justify-center">
      <svg viewBox="0 0 112 112" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle
          cx="56"
          cy="56"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="9"
        />
        <circle
          cx="56"
          cy="56"
          r={radius}
          fill="none"
          stroke="#f6b64b"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-[stroke-dashoffset] duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-white">
        <span className="text-[21px] font-bold leading-none tracking-tight">{percent}%</span>
        <span className="mt-1 text-[10px] font-medium tracking-wide text-white/75 uppercase">
          of target
        </span>
      </div>
    </div>
  );
}
