import { Minus, Plus } from 'lucide-react'

export default function Quantity({ value, onChange, max = 6, busy }) {
  return (
    <div className="quantity">
      <button aria-label="Remove seat" disabled={busy || value <= 1} onClick={() => onChange(value - 1)}>
        <Minus size={16} />
      </button>
      <strong>{value}</strong>
      <button aria-label="Add seat" disabled={busy || value >= Math.min(6, max)} onClick={() => onChange(value + 1)}>
        <Plus size={16} />
      </button>
    </div>
  )
}
