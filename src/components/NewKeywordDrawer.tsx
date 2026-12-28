import { useState } from 'react'
import type { Keyword } from '../data/keywords.ts'
import { KEYWORD_LABELS, MAX_KEYWORD_LENGTH, isTrackedKeyword } from '../lib/newKeyword.ts'
import { cn } from '../lib/cn.ts'

type NewKeywordDrawerProps = {
  keywords: readonly Keyword[]
  onClose: () => void
  onCreate: (name: string, labels: string[]) => void
}

export function NewKeywordDrawer({ keywords, onClose, onCreate }: NewKeywordDrawerProps) {
  const [name, setName] = useState('')
  const [labels, setLabels] = useState<readonly string[]>([])
  const tracked = isTrackedKeyword(name, keywords)
  const canCreate = name.trim().length > 0 && !tracked

  return (
    <aside
      className="drawer-in fixed top-0 right-0 z-50 flex h-full w-[380px] max-w-full flex-col border-l border-border-primary bg-bg-modal shadow-overlay"
      role="dialog"
      aria-modal="false"
      aria-label="New keyword"
    >
      <form
        className="flex min-h-0 flex-1 flex-col gap-3 p-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (canCreate) onCreate(name, [...labels])
        }}
      >
        <h2>New keyword</h2>
        <div className="flex flex-col gap-1 text-cell text-fg-secondary">
          <label htmlFor="keyword-name">Keyword</label>
          <input
            id="keyword-name"
            className="field w-full px-2"
            value={name}
            maxLength={MAX_KEYWORD_LENGTH}
            autoFocus
            autoComplete="off"
            aria-invalid={tracked}
            aria-describedby="keyword-name-note"
            onChange={(event) => setName(event.target.value)}
          />
          <p id="keyword-name-note" aria-live="polite">
            {tracked ? 'This keyword is already in the table.' : 'It starts without ranks. Days without a rank stay hatched.'}
          </p>
        </div>
        <fieldset className="flex flex-col gap-1">
          <legend className="text-cell text-fg-secondary">Labels</legend>
          <div className="flex flex-wrap gap-2">
            {KEYWORD_LABELS.map((label) => {
              const selected = labels.includes(label)
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={selected}
                  className={cn(
                    'h-7 rounded-control border px-2 text-cell',
                    selected
                      ? 'border-border-brand-primary bg-bg-brand-tertiary text-fg-brand-primary'
                      : 'border-border-input bg-bg-input text-fg-primary hover:bg-bg-primary-hover',
                  )}
                  onClick={() =>
                    setLabels((current) => (selected ? current.filter((item) => item !== label) : [...current, label]))
                  }
                >
                  {label}
                </button>
              )
            })}
          </div>
        </fieldset>
        <div className="mt-auto flex justify-end gap-2">
          <button type="button" className="h-8 rounded-control border border-border-primary bg-bg-primary px-3 text-fg-primary hover:bg-bg-primary-hover" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className={cn(
              'h-8 rounded-control px-3',
              canCreate ? 'bg-bg-brand-primary text-fg-on-brand hover:bg-bg-brand-primary-hover' : 'cursor-default bg-bg-disabled text-fg-disabled',
            )}
            disabled={!canCreate}
          >
            Add keyword
          </button>
        </div>
      </form>
    </aside>
  )
}
