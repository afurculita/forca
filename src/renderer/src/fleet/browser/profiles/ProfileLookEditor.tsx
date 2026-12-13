import { Input } from '@/components/ui/input'
import { cn } from '@/lib/class-names'
import { LookDot } from './ProfileDot'
import { PROFILE_COLORS, PROFILE_EMOJIS } from './profile-look'

export type ProfileLookDraft = { name: string; color: string; emoji: string }

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background'

/** Name, color and emoji in one block. The new-profile dialog and Settings share it. */
export function ProfileLookEditor({
  draft,
  onChange,
  nameDisabled = false,
  autoFocusName = false,
  idPrefix
}: {
  draft: ProfileLookDraft
  onChange: (next: ProfileLookDraft) => void
  /** The Default profile keeps its name. */
  nameDisabled?: boolean
  autoFocusName?: boolean
  idPrefix: string
}): React.JSX.Element {
  const customEmoji = PROFILE_EMOJIS.includes(draft.emoji) ? '' : draft.emoji
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center gap-2.5">
        <LookDot look={draft} size="lg" />
        <Input
          id={`${idPrefix}-name`}
          aria-label="Profile name"
          value={draft.name}
          maxLength={50}
          disabled={nameDisabled}
          autoFocus={autoFocusName}
          onChange={(event) => onChange({ ...draft, name: event.target.value })}
          className="h-8 flex-1"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="w-11 text-xs text-muted-foreground">Color</span>
        <div role="radiogroup" aria-label="Color" className="flex flex-wrap items-center gap-1.5">
          {PROFILE_COLORS.map((color) => {
            const checked = color.hex.toLowerCase() === draft.color.toLowerCase()
            return (
              <button
                key={color.hex}
                type="button"
                role="radio"
                aria-checked={checked}
                aria-label={color.label}
                title={color.label}
                onClick={() => onChange({ ...draft, color: color.hex })}
                className={cn(
                  'size-5 rounded-full',
                  FOCUS_RING,
                  checked && 'ring-2 ring-foreground ring-offset-2 ring-offset-background'
                )}
                style={{ backgroundColor: color.hex }}
              />
            )
          })}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="w-11 text-xs text-muted-foreground">Emoji</span>
        <div role="radiogroup" aria-label="Emoji" className="flex flex-wrap items-center gap-1">
          {PROFILE_EMOJIS.map((emoji) => {
            const checked = emoji === draft.emoji
            return (
              <button
                key={emoji}
                type="button"
                role="radio"
                aria-checked={checked}
                aria-label={`Emoji ${emoji}`}
                onClick={() => onChange({ ...draft, emoji: checked ? '' : emoji })}
                className={cn(
                  'grid size-[26px] place-items-center rounded-md text-sm hover:bg-accent',
                  FOCUS_RING,
                  checked && 'bg-accent ring-1 ring-inset ring-border'
                )}
              >
                {emoji}
              </button>
            )
          })}
          <Input
            id={`${idPrefix}-emoji`}
            aria-label="Or type any emoji"
            placeholder="Other"
            maxLength={8}
            value={customEmoji}
            onChange={(event) => onChange({ ...draft, emoji: event.target.value.trim() })}
            className="h-7 w-16"
          />
        </div>
      </div>
    </div>
  )
}
