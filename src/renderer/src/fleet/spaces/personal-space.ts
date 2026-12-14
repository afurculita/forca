import { useSpaceRecords } from './space-records-store'
import { createSpace } from './space-home'
import type { SpaceId } from './spaces-model'

const PERSONAL_COLOR = '#737373'

let making: Promise<SpaceId | null> | null = null

/**
 * The Personal space (`~/Forca/Spaces/Personal`, grey, a house): made on first run in spaces
 * mode, or when the first outside link arrives.
 */
export function ensurePersonalSpace(): Promise<SpaceId | null> {
  const { personalId, records } = useSpaceRecords.getState()
  if (personalId && records[personalId]) {
    return Promise.resolve(personalId)
  }
  making ??= createSpace({
    name: 'Personal',
    color: PERSONAL_COLOR,
    icon: { type: 'emoji', emoji: '🏠' }
  })
    .then((id) => {
      if (id) {
        useSpaceRecords.getState().setPersonalId(id)
      }
      return id
    })
    .finally(() => {
      making = null
    })
  return making
}
