import { useEffect, useState } from 'react'
import { TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { cn } from '@/lib/class-names'
import type { ForcaProfileSite } from '../../../../../shared/fleet/browser-profiles'
import { usePickerProfiles } from './ProfilePicker'
import type { ProfileStart } from './profile-store'

const SHOWN_SITES = 12

function useProfileSites(profileId: string): ForcaProfileSite[] | null {
  const [sites, setSites] = useState<{ id: string; list: ForcaProfileSite[] } | null>(null)
  useEffect(() => {
    let live = true
    void window.api.fleet?.browserProfiles
      .listSites(profileId)
      .then((list) => (live ? setSites({ id: profileId, list }) : null))
      .catch(() => (live ? setSites({ id: profileId, list: [] }) : null))
    return () => {
      live = false
    }
  }, [profileId])
  return sites?.id === profileId ? sites.list : null
}

function Option({
  value,
  current,
  last,
  title,
  description,
  onChange,
  children
}: {
  value: ProfileStart
  current: ProfileStart
  last: ProfileStart
  title: string
  description: string
  onChange: (value: ProfileStart) => void
  children?: React.ReactNode
}): React.JSX.Element {
  const on = value === current
  return (
    <div
      className={cn(
        'rounded-md border px-3 py-2.5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
        on ? 'border-foreground/40 bg-accent/30' : 'border-border'
      )}
    >
      <label className="flex cursor-pointer items-start gap-2.5">
        <input
          type="radio"
          name="forca-profile-start"
          value={value}
          checked={on}
          onChange={() => onChange(value)}
          className="mt-1 accent-foreground focus-visible:outline-none"
        />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-sm font-medium">
            {title}
            {value === last ? (
              <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                your last choice
              </span>
            ) : null}
          </span>
          <span className="text-xs text-muted-foreground">{description}</span>
        </span>
      </label>
      {on && children ? <div className="mt-2 pl-6">{children}</div> : null}
    </div>
  )
}

export function CopySignInsChoice({
  fromProfileId,
  onFromChange,
  sites,
  onSitesChange
}: {
  fromProfileId: string
  onFromChange: (profileId: string) => void
  /** Null means every site. */
  sites: string[] | null
  onSitesChange: (sites: string[] | null) => void
}): React.JSX.Element {
  const profiles = usePickerProfiles()
  const available = useProfileSites(fromProfileId)
  const [showAll, setShowAll] = useState(false)
  const shown = showAll ? available : available?.slice(0, SHOWN_SITES)
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Select value={fromProfileId} onValueChange={onFromChange}>
          <SelectTrigger size="sm" aria-label="Copy from" className="min-w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {profiles.map((profile) => (
              <SelectItem key={profile.id} value={profile.id}>
                {profile.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div role="group" aria-label="Which sites" className="flex gap-1">
          <Button
            type="button"
            size="xs"
            variant={sites === null ? 'secondary' : 'ghost-muted'}
            aria-pressed={sites === null}
            onClick={() => onSitesChange(null)}
          >
            All {available ? `${available.length} ` : ''}sites
          </Button>
          <Button
            type="button"
            size="xs"
            variant={sites !== null ? 'secondary' : 'ghost-muted'}
            aria-pressed={sites !== null}
            onClick={() => onSitesChange(available?.map((site) => site.site) ?? [])}
          >
            Choose sites
          </Button>
        </div>
      </div>
      {sites !== null ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1">
          {available === null ? (
            <span className="text-xs text-muted-foreground">Loading sites…</span>
          ) : available.length === 0 ? (
            <span className="text-xs text-muted-foreground">This profile has no sign-ins.</span>
          ) : null}
          {shown?.map((site) => (
            <label key={site.site} className="flex items-center gap-1.5 text-xs">
              <Checkbox
                checked={sites.includes(site.site)}
                onCheckedChange={(checked) =>
                  onSitesChange(
                    checked === true
                      ? [...sites, site.site]
                      : sites.filter((entry) => entry !== site.site)
                  )
                }
              />
              <span className="truncate">{site.site}</span>
            </label>
          ))}
          {available && available.length > SHOWN_SITES && !showAll ? (
            <Button type="button" size="xs" variant="link-muted" onClick={() => setShowAll(true)}>
              and {available.length - SHOWN_SITES} more…
            </Button>
          ) : null}
        </div>
      ) : null}
      <p className="flex items-start gap-1.5 text-xs text-status-warning-text">
        <TriangleAlert className="mt-px size-3.5 shrink-0" aria-hidden="true" />
        Signing out of a copied site in one profile does not sign you out in the other.
      </p>
    </div>
  )
}

/** "What should it start with?": empty, a copy of a profile's sign-ins, or an import. */
export function NewProfileStartOptions({
  start,
  last,
  onStartChange,
  copyChoice
}: {
  start: ProfileStart
  last: ProfileStart
  onStartChange: (start: ProfileStart) => void
  copyChoice: React.ReactNode
}): React.JSX.Element {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-xs text-muted-foreground">What should it start with?</legend>
      <Option
        value="empty"
        current={start}
        last={last}
        onChange={onStartChange}
        title="Empty"
        description="Signed out everywhere. Good for a test user or a second account."
      />
      <Option
        value="copy"
        current={start}
        last={last}
        onChange={onStartChange}
        title="Copy sign-ins from a profile"
        description="Copies the sign-in cookies as they are now. After that the two profiles are separate."
      >
        {copyChoice}
      </Option>
      <Option
        value="import"
        current={start}
        last={last}
        onChange={onStartChange}
        title="Import from another browser"
        description="Sign-ins from Chrome, Arc, Firefox or another browser on this computer. The import window opens next."
      />
    </fieldset>
  )
}
