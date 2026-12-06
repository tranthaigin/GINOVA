import React from "react";

export function GinovaLogo({ size = 32, showText = true }: { size?: number; showText?: boolean }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="ginovaGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#818cf8" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="36" height="36" rx="10" fill="#111115" stroke="url(#ginovaGrad)" strokeWidth="2.2" />
        <path
          d="M26.5 14.5C24.8 12.6 22.3 11.5 19.5 11.5C14.3 11.5 10.5 15.3 10.5 20C10.5 24.7 14.3 28.5 19.5 28.5C24.2 28.5 28 25.3 28.5 20.5H20.5"
          stroke="url(#ginovaGrad)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="28.5" cy="14" r="2.2" fill="#38bdf8" />
      </svg>
      {showText && (
        <span className="text-xl font-bold tracking-tight text-white">
          GIN<span className="text-sky-400">OVA</span>
        </span>
      )}
    </div>
  );
}
