/** Logo EVIDA: candlestick + centang V dalam orbit, dengan wordmark. */
export default function Logo({ height = 40, tagline = true }: { height?: number; tagline?: boolean }) {
  const w = tagline ? 640 : 470
  return (
    <svg height={height} viewBox={`0 0 ${w} 150`} className="text-white" role="img" aria-label="EVIDA Market Intelligence">
      {/* candlestick */}
      {[[30, 85, 42, '#22d3b6'], [56, 62, 66, '#22d3b6'], [82, 42, 38, 'currentColor'], [108, 18, 46, '#22d3b6']].map(([x, y, h, c], i) => (
        <g key={i}>
          <line x1={+x + 7} x2={+x + 7} y1={+y - 12} y2={+y + +h + 12} stroke={c as string} strokeWidth="2" />
          <rect x={x as number} y={y as number} width="14" height={h as number} fill={c as string} />
        </g>
      ))}
      {/* centang V */}
      <path d="M44,96 L72,96 L88,114 L128,64 L148,64 L90,142 Z" fill="currentColor" transform="translate(-4,-12) scale(.92)" />
      {/* orbit */}
      <path d="M44,60 C10,88 14,118 52,124 C70,127 90,124 106,118" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" transform="translate(-2,-6)" />
      <path d="M78,102 C118,86 150,64 134,44 C124,34 104,34 74,40" fill="none" stroke="#2e8ef0" strokeWidth="7" strokeLinecap="round" transform="translate(4,-2)" />
      <circle cx="138" cy="38" r="8" fill="#2e8ef0" />
      <circle cx="34" cy="122" r="7" fill="#22d3b6" stroke="var(--color-ink)" strokeWidth="2" />
      {/* wordmark */}
      <text x="182" y="92" fontSize="82" fontWeight="800" fill="currentColor" fontFamily="Inter, sans-serif" letterSpacing="2">
        E<tspan fill="#22d3b6">V</tspan>IDA
      </text>
      {tagline && (
        <text x="184" y="132" fontSize="19" fontWeight="500" fill="currentColor" fontFamily="Inter, sans-serif" letterSpacing="10.5">MARKET INTELLIGENCE</text>
      )}
    </svg>
  )
}
