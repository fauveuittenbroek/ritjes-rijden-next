export type RouteVariant = "first" | "second";

export function RouteMapArtwork({ variant = "first", from, to }: { variant?: RouteVariant; from: string; to: string }) {
  const first = variant === "first";
  return (
    <div className={`ride-preview-map ride-preview-map-${variant}`} role="img" aria-label={`Route van ${from} naar ${to}`}>
      <svg viewBox="0 0 720 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="720" height="300" fill="#edf3e9" />
        <path d="M0 52 110 20 194 42 257 9 339 46 410 19 493 55 574 22 720 48v83l-96 23-98-24-88 30-96-18-104 36-98-24-82 18-58-30Z" fill="#e1ecdf" />
        <path d="M-20 244 80 212l78 22 100-45 90 15 78-41 100 22 103-53 110 17" fill="none" stroke="#d5e7ee" strokeWidth="25" />
        <path d="M-30 77 120 100 205 84l105 40 95-12 90 42 87-14 170 39M40 -20l29 105-20 77 45 145M210 -20l-8 92 49 77-13 171M405 -30l-21 106 42 75-20 170M586 -10l-28 93 34 93-18 155M-20 187l113-20 93 33 101-22 87 31 99-25 95 31 181-26" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M-20 77 120 100 205 84l105 40 95-12 90 42 87-14 170 39M40 -20l29 105-20 77 45 145M210 -20l-8 92 49 77-13 171M405 -30l-21 106 42 75-20 170M586 -10l-28 93 34 93-18 155M-20 187l113-20 93 33 101-22 87 31 99-25 95 31 181-26" fill="none" stroke="#d6ddd5" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d={first ? "M126 212C177 187 190 129 263 132S354 200 419 176 503 94 591 87" : "M136 82C198 97 222 180 301 176S392 99 461 122 531 209 604 220"} fill="none" stroke="#fff" strokeWidth="18" strokeLinecap="round" />
        <path d={first ? "M126 212C177 187 190 129 263 132S354 200 419 176 503 94 591 87" : "M136 82C198 97 222 180 301 176S392 99 461 122 531 209 604 220"} fill="none" stroke="#1f5d80" strokeWidth="8" strokeLinecap="round" />
        <g transform={first ? "translate(126 212)" : "translate(136 82)"}>
          <circle r="23" fill="#fff" opacity=".9" />
          <circle r="17" fill="#1f5d80" />
          <text y="6" textAnchor="middle" fill="#fff" fontFamily="Arial, sans-serif" fontSize="17" fontWeight="700">A</text>
        </g>
        <g transform={first ? "translate(591 87)" : "translate(604 220)"}>
          <circle r="23" fill="#fff" opacity=".9" />
          <circle r="17" fill="#2f7d72" />
          <text y="6" textAnchor="middle" fill="#fff" fontFamily="Arial, sans-serif" fontSize="17" fontWeight="700">B</text>
        </g>
      </svg>
      <span className="ride-preview-map-caption">Routekaart</span>
    </div>
  );
}
