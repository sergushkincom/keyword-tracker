import { EVENT_COLORS, type TrackerEvent } from '../data/events.ts'
import { KEYWORDS, type Keyword } from '../data/keywords.ts'
import { MAX_KEYWORD_LENGTH, createKeyword, isTrackedKeyword } from './newKeyword.ts'

const STORAGE_KEY = 'keyword-tracker:added:v1'

/** What the visitor added on top of the seeded table. */
export type Additions = { keywords: Keyword[]; events: TrackerEvent[] }

const none = (): Additions => ({ keywords: [], events: [] })

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== ''
const isDay = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)

function readEvent(value: unknown): TrackerEvent | null {
  if (!isRecord(value)) return null
  const { id, name, label, startDate, endDate } = value
  const color = EVENT_COLORS.find((item) => item === value.color)
  if (!isText(id) || !isText(name) || !isText(label) || !color) return null
  if (!isDay(startDate) || !isDay(endDate) || startDate > endDate) return null
  return { id, name, label, color, startDate, endDate }
}

/** Only the name and the labels are stored. Ranks are never stored, because an added keyword has none. */
export function serializeAdditions({ keywords, events }: Additions): string {
  return JSON.stringify({ keywords: keywords.map(({ name, labels }) => ({ name, labels })), events })
}

/** Anything that does not look like something the drawers can create is skipped. */
export function parseAdditions(raw: string | null): Additions {
  if (raw === null) return none()
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return none()
  }
  if (!isRecord(data)) return none()
  const keywords: Keyword[] = []
  for (const item of Array.isArray(data.keywords) ? data.keywords : []) {
    if (!isRecord(item) || !isText(item.name) || item.name.length > MAX_KEYWORD_LENGTH) continue
    if (isTrackedKeyword(item.name, [...keywords, ...KEYWORDS])) continue
    keywords.push(createKeyword(item.name, Array.isArray(item.labels) ? item.labels.filter(isText) : []))
  }
  const events: TrackerEvent[] = []
  for (const item of Array.isArray(data.events) ? data.events : []) {
    const event = readEvent(item)
    if (event && !events.some((known) => known.id === event.id)) events.push(event)
  }
  return { keywords, events }
}

/** Storage can be blocked, for example in a private window. The table then works for this visit only. */
export function loadAdditions(): Additions {
  try {
    return parseAdditions(window.localStorage.getItem(STORAGE_KEY))
  } catch {
    return none()
  }
}

export function saveAdditions(additions: Additions): void {
  try {
    if (additions.keywords.length === 0 && additions.events.length === 0) window.localStorage.removeItem(STORAGE_KEY)
    else window.localStorage.setItem(STORAGE_KEY, serializeAdditions(additions))
  } catch {
    // Nothing to do: the additions stay on screen until the page is closed.
  }
}
