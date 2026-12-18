// Forca fork: rooms hide the tab strip, and with it upstream's speaker on a page that plays sound.
// A page another chat opened can play on, out of sight. These marks show where the sound comes
// from: on the chat's sidebar row, and on the page's row in the room tree and the Tabs list
// (click to mute).
import type React from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { SoundBars } from '../now-playing/SoundBars'

export type PagesSound = 'playing' | 'muted' | null

/** Whether any of these browser tabs (their entity ids) plays sound, or was muted. */
export function usePagesSound(browserTabIds: readonly string[]): PagesSound {
  return useAppStoreFields(
    ['browserPagesByWorkspace', 'browserAudiblePageIds', 'browserAudioMutedTabIds'],
    (s): PagesSound => {
      const audible = browserTabIds.filter((id) =>
        (s.browserPagesByWorkspace[id] ?? []).some((page) => s.browserAudiblePageIds[page.id])
      )
      if (audible.length === 0) {
        return null
      }
      return audible.every((id) => s.browserAudioMutedTabIds[id]) ? 'muted' : 'playing'
    }
  )
}

function useSoundLabel(sound: PagesSound): string {
  const t = useTranslate()
  return sound === 'muted'
    ? t('fleet.chatRooms.sound.muted', 'A page here is muted')
    : t('fleet.chatRooms.sound.playing', 'A page here is playing sound')
}

/** A small speaker on a chat's sidebar row while one of its pages plays sound. */
export function RoomSoundMark({
  browserTabIds
}: {
  browserTabIds: readonly string[]
}): React.JSX.Element | null {
  const sound = usePagesSound(browserTabIds)
  const label = useSoundLabel(sound)
  if (!sound) {
    return null
  }
  const Icon = sound === 'muted' ? VolumeX : Volume2
  return (
    <span data-forca-room-sound={sound} title={label} className="inline-flex text-foreground/80">
      <Icon className="size-2.5" aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  )
}

/** The speaker on a page's tree row: shown while it plays; a click mutes or unmutes it. */
export function PageSoundButton({
  browserTabId,
  className
}: {
  browserTabId: string
  className?: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const sound = usePagesSound([browserTabId])
  if (!sound) {
    return null
  }
  const muted = sound === 'muted'
  const label = muted
    ? t('fleet.chatRooms.sound.unmute', 'Unmute this page')
    : t('fleet.chatRooms.sound.mute', 'Mute this page')
  return (
    <button
      type="button"
      data-chat-room-tree-sound={muted ? 'muted' : 'playing'}
      aria-label={label}
      title={label}
      onClick={() => useAppStore.getState().setBrowserTabAudioMuted(browserTabId, !muted)}
      className={cn(
        'group/sound grid size-5 shrink-0 place-items-center rounded text-foreground/80 hover:bg-accent hover:text-foreground',
        className
      )}
    >
      {muted ? (
        <VolumeX className="size-3.5" />
      ) : (
        <>
          {/* Moving bars while it plays (media-player.md step 3); the speaker on hover says a click mutes. */}
          <SoundBars className="group-hover/sound:hidden" />
          <Volume2 className="hidden size-3.5 group-hover/sound:block" />
        </>
      )}
    </button>
  )
}
