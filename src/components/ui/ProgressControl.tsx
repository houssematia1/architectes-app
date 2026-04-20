import { useState, useEffect, useRef } from 'react'
import { CheckCircle2 } from 'lucide-react'

interface ProgressControlProps {
  value:     number        // 0–100
  onChange:  (v: number) => void
  saving?:   boolean
}

const PRESETS = [0, 25, 50, 75, 100]

function progressColor(p: number): 'danger' | 'warning' | 'primary' | 'success' {
  if (p === 100) return 'success'
  if (p >= 50)   return 'primary'
  if (p >= 20)   return 'warning'
  return 'danger'
}

const labelColor: Record<ReturnType<typeof progressColor>, string> = {
  danger:  'text-danger-600',
  warning: 'text-warning-600',
  primary: 'text-primary-700',
  success: 'text-success-600',
}

export function ProgressControl({ value, onChange, saving }: ProgressControlProps) {
  const [local, setLocal] = useState(value)
  const commitTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Keep in sync if parent updates (e.g. after save)
  useEffect(() => { setLocal(value) }, [value])

  function handleSlider(e: React.ChangeEvent<HTMLInputElement>) {
    const v = Number(e.target.value)
    setLocal(v)
    if (commitTimer.current) clearTimeout(commitTimer.current)
    commitTimer.current = setTimeout(() => onChange(v), 600)
  }

  function handlePreset(v: number) {
    setLocal(v)
    if (commitTimer.current) clearTimeout(commitTimer.current)
    onChange(v)
  }

  const color = progressColor(local)

  return (
    <div className="space-y-4">
      {/* Big percentage + status */}
      <div className="flex items-end justify-between">
        <div className="flex items-baseline gap-1">
          <span className={['text-4xl font-bold font-display tabular-nums', labelColor[color]].join(' ')}>
            {local}
          </span>
          <span className="text-lg font-body text-slate-400">%</span>
        </div>

        <div className="flex items-center gap-1.5">
          {local === 100 && (
            <CheckCircle2 size={16} className="text-success-500" />
          )}
          <span className="text-xs font-body text-slate-400">
            {saving ? 'Enregistrement…' :
              local === 0   ? 'Non commencé' :
              local === 100 ? 'Terminé ✓'    :
              'En cours'}
          </span>
        </div>
      </div>

      {/* Slider */}
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={local}
        onChange={handleSlider}
        className="w-full cursor-pointer accent-primary-700"
        style={{ height: '36px' }}
      />

      {/* Preset buttons */}
      <div className="flex gap-2">
        {PRESETS.map(p => (
          <button
            key={p}
            onClick={() => handlePreset(p)}
            className={[
              'flex-1 h-9 rounded-xl text-sm font-medium font-body border transition-all',
              local === p
                ? 'bg-primary-700 text-white border-primary-700'
                : 'bg-white text-slate-600 border-slate-200 active:bg-slate-50',
            ].join(' ')}
          >
            {p === 100 ? '✓' : `${p}%`}
          </button>
        ))}
      </div>
    </div>
  )
}
