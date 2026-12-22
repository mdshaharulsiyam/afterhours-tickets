import { useState, useEffect } from 'react'
import Cards, { useSaved } from '../components/catalog/Cards'
import Filters from '../components/catalog/Filters'
import Hero from '../components/catalog/Hero'
import { Empty, Feedback } from '../components/Feedback'
import { useData } from '../lib/api'

const defaults = { category: '', q: '', page: 1, sort: 'soon' }

export default function Discover() {
  const [filters, setFilters] = useState(defaults)
  const [query, setQuery] = useState('')
  const saved = useSaved()
  const update = (change) => setFilters({ ...filters, page: 1, ...change })
  useEffect(() => {
    const timer = setTimeout(() => setQuery(filters.q), 200)
    return () => clearTimeout(timer)
  }, [filters.q])
  const params = new URLSearchParams({ ...filters, q: query })
  if (!filters.category) params.delete('category')
  const { data, error, reload } = useData('/events?' + params)
  const pages = data && Math.ceil(data.total / data.size)
  function turn(page) {
    update({ page })
    document.getElementById('events').scrollIntoView()
  }
  return (
    <>
      <Hero />
      <section id="events">
        <Filters update={update} filters={filters} />
        {!data ? (
          <Feedback error={error} reload={reload} />
        ) : data.total ? (
          <Cards events={data.events} {...saved} />
        ) : (
          <Empty>
            No events found. <button onClick={() => setFilters(defaults)}>Reset filters</button>
          </Empty>
        )}
        {pages > 1 && (
          <div className="pager">
            <button className="outline" disabled={filters.page === 1} onClick={() => turn(filters.page - 1)}>
              Previous
            </button>
            {filters.page} / {pages}
            <button className="outline" disabled={filters.page === pages} onClick={() => turn(filters.page + 1)}>
              Next
            </button>
          </div>
        )}
      </section>
    </>
  )
}
