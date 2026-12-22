import { ArrowDownUp, ChevronDown, Clapperboard, LayoutGrid, Mic, Music2, Palette, Search } from 'lucide-react'
import { categories } from '@afterhours/api/options'

const icons = [LayoutGrid, Music2, Mic, Palette, Clapperboard]

export default function Filters({ update, filters }) {
  return (
    <>
      <div className="toolbar">
        <h2>Upcoming events</h2>
        <div className="tools">
          <label className="search">
            <Search size={19} />
            <input
              aria-label="Search events"
              type="search"
              placeholder="Search events..."
              maxLength={80}
              value={filters.q}
              onChange={(e) => update({ q: e.target.value })}
            />
          </label>
          <label className="sort">
            <ArrowDownUp size={16} />
            <select aria-label="Sort events" value={filters.sort} onChange={(e) => update({ sort: e.target.value })}>
              <option value="soon">Soonest</option>
              <option value="low">Price low to high</option>
              <option value="high">Price high to low</option>
            </select>
            <ChevronDown size={15} />
          </label>
        </div>
      </div>
      <div className="chips">
        {['All events', ...categories].map((name, i) => {
          const Icon = icons[i]
          const value = i ? name : ''
          return (
            <button key={name} aria-pressed={filters.category === value} onClick={() => update({ category: value })}>
              <Icon size={16} />
              {name}
            </button>
          )
        })}
      </div>
    </>
  )
}
