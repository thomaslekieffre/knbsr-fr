import { useId } from "react";

/** Ballon de basket (logo du site). Dessin unique : public/favicon.svg en est la copie statique. Décoratif (aria-hidden). */
export default function BallIcon({ size = 32, className }: { size?: number; className?: string }) {
  const id = useId();
  const seam = { stroke: "#7A2E00", strokeWidth: 1.8, fill: "none", strokeLinecap: "round" as const };
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id} x1="6" y1="4" x2="27" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFB45A" />
          <stop offset="1" stopColor="#FF6A00" />
        </linearGradient>
      </defs>
      <circle cx="16" cy="16" r="14" fill={`url(#${id})`} stroke="#7A2E00" strokeWidth="2" />
      <path d="M16 2v28" {...seam} />
      <path d="M2 16h28" {...seam} />
      <path d="M6.2 5.2c5.2 3.2 7.6 7.4 7.6 10.8s-2.4 7.6-7.6 10.8" {...seam} />
      <path d="M25.8 5.2c-5.2 3.2-7.6 7.4-7.6 10.8s2.4 7.6 7.6 10.8" {...seam} />
    </svg>
  );
}
