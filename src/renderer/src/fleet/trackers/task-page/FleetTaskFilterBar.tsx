import { useState } from 'react'
import { Bookmark, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import type { TrackerFields } from '../../../../../shared/fleet/trackers/tracker-types'
import { DEFAULT_FILTERS, UNASSIGNED } from './fleet-task-filters'
import type { FleetTaskBrowser } from './use-fleet-task-browser'

const ANY = '__any__'

function FilterSelect({
  label,
  value,
  options,
  onChange
}: {
  label: string
  value: string | null
  options: { id: string; label: string }[]
  onChange: (value: string | null) => void
}): React.JSX.Element | null {
  if (options.length === 0) {
    return null
  }
  return (
    <Select value={value ?? ANY} onValueChange={(next) => onChange(next === ANY ? null : next)}>
      <SelectTrigger size="sm" className="w-40" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ANY}>Any {label.toLowerCase()}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.id} value={option.id}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function FleetTaskFilterBar({
  browser,
  fields
}: {
  browser: FleetTaskBrowser
  fields: TrackerFields
}): React.JSX.Element {
  const { filters } = browser
  const [naming, setNaming] = useState<string | null>(null)
  const active = filters.statusId !== null || filters.assigneeId !== null || filters.label !== null
  return (
    <div className="flex flex-wrap items-center gap-2">
      <FilterSelect
        label="Status"
        value={filters.statusId}
        options={fields.statuses}
        onChange={(statusId) => browser.setFilters({ statusId })}
      />
      <FilterSelect
        label="Assignee"
        value={filters.assigneeId}
        options={[
          { id: UNASSIGNED, label: 'Nobody' },
          ...fields.people.map((person) => ({ id: person.id, label: person.name }))
        ]}
        onChange={(assigneeId) => browser.setFilters({ assigneeId })}
      />
      <FilterSelect
        label="Label"
        value={filters.label}
        options={fields.labels.map((label) => ({ id: label, label }))}
        onChange={(label) => browser.setFilters({ label })}
      />
      {active ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => browser.setFilters({ ...DEFAULT_FILTERS, text: filters.text })}
        >
          <X />
          Clear
        </Button>
      ) : null}
      <span className="flex-1" />
      {naming !== null ? (
        <form
          className="flex items-center gap-1"
          onSubmit={(event) => {
            event.preventDefault()
            if (naming.trim()) {
              browser.saveFilter(naming.trim())
            }
            setNaming(null)
          }}
        >
          <Input
            autoFocus
            value={naming}
            placeholder="Filter name"
            aria-label="Filter name"
            className="h-8 w-40"
            onChange={(event) => setNaming(event.target.value)}
            onKeyDown={(event) => event.key === 'Escape' && setNaming(null)}
          />
          <Button type="submit" size="sm" disabled={!naming.trim()}>
            Save
          </Button>
        </form>
      ) : (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm">
              <Bookmark />
              Saved filters
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {browser.savedFilters.map((saved) => (
              <DropdownMenuItem key={saved.id} onSelect={() => browser.applyFilter(saved)}>
                <span className="flex-1">{saved.name}</span>
                <button
                  type="button"
                  aria-label={`Delete filter ${saved.name}`}
                  className="text-muted-foreground hover:text-foreground"
                  onClick={(event) => {
                    event.stopPropagation()
                    browser.deleteFilter(saved.id)
                  }}
                >
                  <X className="size-3" />
                </button>
              </DropdownMenuItem>
            ))}
            {browser.savedFilters.length > 0 ? <DropdownMenuSeparator /> : null}
            <DropdownMenuItem onSelect={() => setNaming('')}>Save current filter…</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  )
}
