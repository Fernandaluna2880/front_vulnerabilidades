interface RiskGaugeProps {
  score: number
  size?: number
}

export function RiskGauge({ score, size = 220 }: RiskGaugeProps) {
  const normalized = Math.max(0, Math.min(100, score))
  const radius = 72
  const length = Math.PI * radius
  const color = normalized >= 75 ? '#fb7185' : normalized >= 45 ? '#fbbf24' : '#34d399'
  const label = normalized >= 75 ? 'Crítico' : normalized >= 45 ? 'Moderado' : 'Controlado'

  return (
    <div className="flex flex-col items-center" style={{ width: size }}>
      <svg viewBox="0 0 200 120" className="w-full">
        <path
          d="M 28 104 A 72 72 0 0 1 172 104"
          fill="none"
          stroke="rgba(148,163,184,0.15)"
          strokeWidth="14"
          strokeLinecap="round"
        />
        <path
          d="M 28 104 A 72 72 0 0 1 172 104"
          fill="none"
          stroke={color}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={`${(normalized / 100) * length} ${length}`}
          style={{ transition: 'stroke-dasharray 700ms ease', filter: `drop-shadow(0 0 6px ${color}66)` }}
        />
      </svg>
      <div className="-mt-10 text-center">
        <p className="text-3xl font-bold text-white">{normalized.toFixed(0)}</p>
        <p className="text-xs uppercase tracking-widest text-slate-500">Riesgo {label}</p>
      </div>
    </div>
  )
}
