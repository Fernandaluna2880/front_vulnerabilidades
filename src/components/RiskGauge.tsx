interface RiskGaugeProps {
  score: number
  size?: number
}

export function RiskGauge({ score, size = 220 }: RiskGaugeProps) {
  const normalized = Math.max(0, Math.min(100, score))
  const radius = 72
  const length = Math.PI * radius
  const color = normalized >= 75 ? '#CC6262' : normalized >= 45 ? '#D99A45' : '#639C7B'
  const label = normalized >= 75 ? 'Crítico' : normalized >= 45 ? 'Moderado' : 'Controlado'

  return (
    <div className="flex flex-col items-center" style={{ width: size }}>
      <svg viewBox="0 0 200 120" className="w-full">
        <path
          d="M 28 104 A 72 72 0 0 1 172 104"
          fill="none"
          stroke="rgba(169,179,189,0.16)"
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
          style={{ transition: 'stroke-dasharray 500ms ease' }}
        />
      </svg>
      <div className="-mt-10 text-center">
        <p className="font-display text-4xl tracking-tight text-slate-100">{normalized.toFixed(0)}</p>
        <p className="mt-1 text-xs text-slate-400">Riesgo {label.toLowerCase()}</p>
      </div>
    </div>
  )
}
