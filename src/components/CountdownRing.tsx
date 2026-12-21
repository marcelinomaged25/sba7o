import React from 'react';

interface CountdownRingProps {
  duration: number;
  remaining: number;
  size?: number;
  strokeWidth?: number;
  large?: boolean;
}

export const CountdownRing: React.FC<CountdownRingProps> = ({
  duration,
  remaining,
  size = 112,
  strokeWidth = 8,
  large = false,
}) => {
  const safeDuration = Math.max(1, duration);
  const progress = Math.max(0, Math.min(1, remaining / safeDuration));
  const radius = (size - strokeWidth - 12) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const formatted = `${mins}:${secs.toString().padStart(2, '0')}`;
  const isLow = remaining <= 10 && remaining > 0;
  const isZero = remaining === 0;

  return (
    <div
      className="relative inline-flex items-center justify-center select-none bg-white border-2 border-xmas-ink shadow-[4px_4px_0_#0B1F14]"
      style={{ width: size, height: size }}
    >
      <svg
        width={size - 8}
        height={size - 8}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={(size - 8) / 2}
          cy={(size - 8) / 2}
          r={radius}
          fill="none"
          stroke="#E5EBE7"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={(size - 8) / 2}
          cy={(size - 8) / 2}
          r={radius}
          fill="none"
          stroke={isZero ? '#991B1B' : isLow ? '#D62828' : '#15803D'}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 0.35s linear' }}
        />
      </svg>
      <span
        dir="ltr"
        className={`absolute font-extrabold tabular-nums tracking-tight ${
          large ? 'text-4xl' : 'text-2xl'
        } ${isZero ? 'text-xmas-red-dark' : isLow ? 'text-xmas-red' : 'text-xmas-ink'}`}
      >
        {formatted}
      </span>
    </div>
  );
};
