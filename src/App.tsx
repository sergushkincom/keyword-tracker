import { useEffect, useRef, useState } from 'react'
import { FilterRow } from './components/FilterRow.tsx'
import { IconRail } from './components/IconRail.tsx'
import { NewEventDrawer } from './components/NewEventDrawer.tsx'
import { NewKeywordDrawer } from './components/NewKeywordDrawer.tsx'
import { ProductCard } from './components/ProductCard.tsx'
import { SelectionBar } from './components/SelectionBar.tsx'
import { SiteFooter } from './components/SiteFooter.tsx'
import { TableToolbar } from './components/TableToolbar.tsx'
import { TopBar } from './components/TopBar.tsx'
import { TrackerTable } from './components/TrackerTable.tsx'
import { KEYWORDS, type Keyword } from './data/keywords.ts'
import { createKeyword } from './lib/newKeyword.ts'
import { csvFileName, downloadCsv, keywordsCsv } from './lib/exportCsv.ts'
import { filterKeywordsByName } from './lib/keywordFilter.ts'
import { loadAdditions, saveAdditions } from './lib/savedAdditions.ts'
import { SEEDED_EVENTS, type EventColor, type TrackerEvent } from './data/events.ts'
import { axisForDays, displayAxisFor, periodById, periodFromSearch, type PeriodId } from './lib/dates.ts'
import type { Span } from './lib/highlight.ts'

type ThemeName = 'light' | 'dark'

export default function App() {
  const [theme, setTheme] = useState<ThemeName>('light')
  const [saved] = useState(loadAdditions)
  const [addedEvents, setAddedEvents] = useState<TrackerEvent[]>(saved.events)
  const events = [...addedEvents, ...SEEDED_EVENTS]
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [tableOnly, setTableOnly] = useState(false)
  const [drawerKey, setDrawerKey] = useState(0)
  const [span, setSpan] = useState<Span | null>(null)
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const [enteredId, setEnteredId] = useState<string | null>(null)
  const [periodId, setPeriodId] = useState<PeriodId>(() => periodFromSearch(window.location.search))
  const [keywordQuery, setKeywordQuery] = useState('')
  const keywordSearchRef = useRef<HTMLInputElement>(null)
  const [addedKeywords, setAddedKeywords] = useState<Keyword[]>(saved.keywords)
  const [keywordDrawerOpen, setKeywordDrawerOpen] = useState(false)
  const allKeywords = [...addedKeywords, ...KEYWORDS]
  const keywords = filterKeywordsByName(allKeywords, keywordQuery)
  const displayAxis = displayAxisFor(axisForDays(periodById(periodId).days))
  const drawerOpenRef = useRef(false)
  drawerOpenRef.current = drawerOpen
  const keywordDrawerOpenRef = useRef(false)
  keywordDrawerOpenRef.current = keywordDrawerOpen

  useEffect(() => {
    if (theme === 'dark') document.documentElement.dataset.theme = 'dark'
    else delete document.documentElement.dataset.theme
  }, [theme])

  useEffect(() => {
    saveAdditions({ keywords: addedKeywords, events: addedEvents })
  }, [addedKeywords, addedEvents])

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
        // One Escape, one step back: an open menu or drawer closes before the table leaves fullscreen.
        // Expanded groups and rows inside the table are not menus, so they do not count.
        const menuOpen = document.querySelector('[aria-expanded="true"]:not(table *)') !== null
        if (!drawerOpenRef.current && !keywordDrawerOpenRef.current && !menuOpen) setTableOnly(false)
        setDrawerOpen(false)
        setKeywordDrawerOpen(false)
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
      setKeywordDrawerOpen(false)
      setDrawerOpen(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function openDrawer() {
    setDrawerKey((key) => key + 1)
    setSpan(null)
    setKeywordDrawerOpen(false)
    setDrawerOpen(true)
  }

  function openKeywordDrawer() {
    closeDrawer()
    setKeywordDrawerOpen(true)
  }

  function addKeyword(name: string, labels: string[]) {
    setAddedKeywords((current) => [createKeyword(name, labels), ...current])
    // A search that does not match would hide the row that was just added.
    setKeywordQuery('')
    setKeywordDrawerOpen(false)
  }

  function closeDrawer() {
    setDrawerOpen(false)
    setSpan(null)
  }

  function createEvent(draft: { name: string; label: string; color: EventColor; startDate: string; endDate: string }) {
    const id = crypto.randomUUID()
    setAddedEvents((current) => [{ id, ...draft }, ...current])
    setEnteredId(id)
    setDrawerOpen(false)
    setSpan(null)
  }

  function removeAdditions() {
    const removed = new Set(addedKeywords.map((keyword) => keyword.id))
    setSelected((current) => new Set([...current].filter((id) => !removed.has(id))))
    setAddedKeywords([])
    setAddedEvents([])
  }

  function clearKeywordFilter() {
    setKeywordQuery('')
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
        {tableOnly ? null : <IconRail />}
        <div className="flex min-w-0 flex-1 flex-col">
          {tableOnly ? null : (
            <TopBar theme={theme} onToggleTheme={() => setTheme((current) => (current === 'light' ? 'dark' : 'light'))} />
          )}
          <main className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 px-4 py-3">
            <h1 className="sr-only">Keyword Tracker</h1>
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
            {tableOnly ? null : <ProductCard />}
            <TableToolbar
              drawerOpen={drawerOpen}
              onNewEvent={openDrawer}
              onNewKeyword={openKeywordDrawer}
              addedCount={addedKeywords.length + addedEvents.length}
              onRemoveAdded={removeAdditions}
              query={keywordQuery}
              onQueryChange={setKeywordQuery}
              searchRef={keywordSearchRef}
              canExport={keywords.length > 0}
              onExport={() => downloadCsv(keywordsCsv(keywords, displayAxis), csvFileName(displayAxis))}
              tableOnly={tableOnly}
              onToggleTableOnly={() => setTableOnly((current) => !current)}
            />
            <p id="keyword-count" className="sr-only" aria-live="polite" aria-atomic="true">
              {keywords.length === 1 ? '1 keyword' : `${keywords.length} keywords`}
            </p>
            <TrackerTable
              keywords={keywords}
              query={keywordQuery}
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
      {tableOnly ? null : <SiteFooter />}
      {drawerOpen ? (
        <NewEventDrawer key={drawerKey} span={span} displayAxis={displayAxis} onClose={closeDrawer} onCreate={createEvent} />
      ) : null}
      {keywordDrawerOpen ? (
        <NewKeywordDrawer keywords={allKeywords} onClose={() => setKeywordDrawerOpen(false)} onCreate={addKeyword} />
      ) : null}
      <SelectionBar
        count={selected.size}
        onSelectAll={() => setSelected(new Set(keywords.map((keyword) => keyword.id)))}
        onDeselectAll={() => setSelected(new Set())}
      />
    </div>
  )
}
