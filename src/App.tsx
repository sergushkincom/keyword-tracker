import { useEffect, useRef, useState } from 'react'
import { FilterRow } from './components/FilterRow.tsx'
import { IconRail } from './components/IconRail.tsx'
import { NewEventDrawer } from './components/NewEventDrawer.tsx'
import { ProductCard } from './components/ProductCard.tsx'
import { SelectionBar } from './components/SelectionBar.tsx'
import { SiteFooter } from './components/SiteFooter.tsx'
import { TableToolbar } from './components/TableToolbar.tsx'
import { TopBar } from './components/TopBar.tsx'
import { TrackerTable } from './components/TrackerTable.tsx'
import { KEYWORDS } from './data/keywords.ts'
import { filterKeywordsByName } from './lib/keywordFilter.ts'
import { filterChangedKeywords } from './lib/rankJump.ts'
import { SEEDED_EVENTS, type EventColor, type TrackerEvent } from './data/events.ts'
import { axisForDays, displayAxisFor, periodById, periodFromSearch, type PeriodId } from './lib/dates.ts'
import type { Span } from './lib/highlight.ts'

type ThemeName = 'light' | 'dark'

export default function App() {
  const [theme, setTheme] = useState<ThemeName>('light')
  const [events, setEvents] = useState<TrackerEvent[]>(SEEDED_EVENTS)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerKey, setDrawerKey] = useState(0)
  const [span, setSpan] = useState<Span | null>(null)
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const [enteredId, setEnteredId] = useState<string | null>(null)
  const [periodId, setPeriodId] = useState<PeriodId>(() => periodFromSearch(window.location.search))
  const [keywordQuery, setKeywordQuery] = useState('')
  const [onlyChanged, setOnlyChanged] = useState(false)
  const keywordSearchRef = useRef<HTMLInputElement>(null)
  const displayAxis = displayAxisFor(axisForDays(periodById(periodId).days))
  const namedKeywords = filterKeywordsByName(KEYWORDS, keywordQuery)
  const keywords = onlyChanged ? filterChangedKeywords(namedKeywords, displayAxis.length) : namedKeywords
  const drawerOpenRef = useRef(false)
  drawerOpenRef.current = drawerOpen

  useEffect(() => {
    if (theme === 'dark') document.documentElement.dataset.theme = 'dark'
    else delete document.documentElement.dataset.theme
  }, [theme])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const raw = params.get('period')
    if (raw === null || raw === periodFromSearch(window.location.search)) return
    params.delete('period')
    const query = params.toString()
    const next = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`
    window.history.replaceState(window.history.state, '', next)
  }, [])

  useEffect(() => {
    const sync = () => {
      setPeriodId(periodFromSearch(window.location.search))
      setSpan(null)
    }
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false)
        setSpan(null)
        return
      }
      if (event.key !== 'e' && event.key !== 'E') return
      const target = event.target
      if (target instanceof HTMLElement) {
        const tag = target.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable) return
      }
      event.preventDefault()
      if (!drawerOpenRef.current) {
        setDrawerKey((key) => key + 1)
        setSpan(null)
      }
      setDrawerOpen(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function openDrawer() {
    setDrawerKey((key) => key + 1)
    setSpan(null)
    setDrawerOpen(true)
  }

  function closeDrawer() {
    setDrawerOpen(false)
    setSpan(null)
  }

  function createEvent(draft: { name: string; label: string; color: EventColor; startDate: string; endDate: string }) {
    const id = crypto.randomUUID()
    setEvents((current) => [{ id, ...draft }, ...current])
    setEnteredId(id)
    setDrawerOpen(false)
    setSpan(null)
  }

  function clearKeywordFilter() {
    setKeywordQuery('')
    setOnlyChanged(false)
    keywordSearchRef.current?.focus()
  }

  function toggleSelected(id: string) {
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-bg-body text-fg-primary">
      <div className="flex min-h-0 flex-1">
        <IconRail />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar theme={theme} onToggleTheme={() => setTheme((current) => (current === 'light' ? 'dark' : 'light'))} />
          <main className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 px-2 py-2">
            <FilterRow
              periodId={periodId}
              onPeriodChange={(id) => {
                setPeriodId(id)
                setSpan(null)
                const url = new URL(window.location.href)
                url.searchParams.set('period', id)
                window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
              }}
            />
            <ProductCard />
            <TableToolbar
              drawerOpen={drawerOpen}
              onNewEvent={openDrawer}
              query={keywordQuery}
              onQueryChange={setKeywordQuery}
              searchRef={keywordSearchRef}
              onlyChanged={onlyChanged}
              onOnlyChangedChange={setOnlyChanged}
            />
            <p id="keyword-count" className="sr-only" aria-live="polite" aria-atomic="true">
              {keywords.length === 1 ? '1 keyword' : `${keywords.length} keywords`}
            </p>
            <TrackerTable
              keywords={keywords}
              query={keywordQuery}
              onlyChanged={onlyChanged}
              searchMatched={namedKeywords.length > 0}
              onClearFilter={clearKeywordFilter}
              events={events}
              displayAxis={displayAxis}
              drawerOpen={drawerOpen}
              span={drawerOpen ? span : null}
              onSpanChange={setSpan}
              selected={selected}
              onToggleSelected={toggleSelected}
              enteredId={enteredId}
              onEntered={() => setEnteredId(null)}
            />
          </main>
        </div>
      </div>
      <SiteFooter />
      {drawerOpen ? (
        <NewEventDrawer key={drawerKey} span={span} displayAxis={displayAxis} onClose={closeDrawer} onCreate={createEvent} />
      ) : null}
      <SelectionBar
        count={selected.size}
        onSelectAll={() => setSelected(new Set(keywords.map((keyword) => keyword.id)))}
        onDeselectAll={() => setSelected(new Set())}
      />
    </div>
  )
}
