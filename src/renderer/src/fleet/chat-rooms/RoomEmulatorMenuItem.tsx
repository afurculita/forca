// Forca fork: "Mobile emulator" in a room's "+" menus (room-emulator.ts opens it in the room).
import { Smartphone } from 'lucide-react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'

/** Whether the mobile emulator is turned on in Settings, so a room's "+" offers it. */
export function useRoomEmulatorOn(): boolean {
  return useAppStoreKey('settings', (settings) => settings?.mobileEmulatorEnabled !== false)
}

export function RoomEmulatorMenuItem({
  onSelect
}: {
  onSelect: () => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const on = useRoomEmulatorOn()
  if (!on) {
    return null
  }
  return (
    <DropdownMenuItem onSelect={onSelect}>
      <Smartphone className="size-3.5" />
      {t('fleet.chatRooms.newEmulator', 'Mobile emulator')}
    </DropdownMenuItem>
  )
}
