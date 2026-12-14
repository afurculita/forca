import { create } from 'zustand'
import { createSharedLocalJson } from '../shared-local-json/shared-local-json'
import {
  addMember,
  parseSpaceRecords,
  removeMember,
  type SpaceRecord,
  type SpaceRecordsSaved
} from './space-records'
import type { SpaceId } from './spaces-model'

const STORAGE_KEY = 'forca.space-records.v1'

type RepoLike = Parameters<typeof addMember>[3]

type SpaceRecordsState = SpaceRecordsSaved & {
  /** Adds or replaces a record. */
  putRecord: (record: SpaceRecord) => void
  updateRecord: (id: SpaceId, change: Partial<Omit<SpaceRecord, 'id'>>) => void
  deleteRecord: (id: SpaceId) => void
  addMember: (space: SpaceId, repoId: string, spaceRepo: RepoLike) => void
  removeMember: (repoId: string) => void
  setPersonalId: (id: SpaceId) => void
  setPaneWidth: (id: SpaceId, width: number) => void
}

function saved(state: SpaceRecordsState): SpaceRecordsSaved {
  return { records: state.records, personalId: state.personalId, paneWidth: state.paneWidth }
}

// One entry per record and per pane width, so windows saving at once keep each other's.
const shared = createSharedLocalJson({
  key: STORAGE_KEY,
  parse: parseSpaceRecords,
  delayMs: 300,
  split: (path) =>
    path.length === 0 || (path.length === 1 && (path[0] === 'records' || path[0] === 'paneWidth'))
})

/** Forca fork: spaces that hold several projects or a space folder, kept in localStorage. */
export const useSpaceRecords = create<SpaceRecordsState>((set, get) => {
  const update = (change: Partial<SpaceRecordsSaved>): void => {
    set(change)
    shared.save()
  }
  return {
    ...shared.load(),
    putRecord: (record) => update({ records: { ...get().records, [record.id]: record } }),
    updateRecord: (id, change) => {
      const record = get().records[id]
      if (record) {
        update({ records: { ...get().records, [id]: { ...record, ...change } } })
      }
    },
    deleteRecord: (id) => {
      const { [id]: _gone, ...records } = get().records
      const { [id]: _width, ...paneWidth } = get().paneWidth
      update({
        records,
        paneWidth,
        ...(get().personalId === id ? { personalId: null } : {})
      })
    },
    addMember: (space, repoId, spaceRepo) =>
      update({ records: addMember(get().records, space, repoId, spaceRepo) }),
    removeMember: (repoId) => update({ records: removeMember(get().records, repoId) }),
    setPersonalId: (personalId) => update({ personalId }),
    setPaneWidth: (id, width) => update({ paneWidth: { ...get().paneWidth, [id]: width } })
  }
})

shared.connect(
  () => saved(useSpaceRecords.getState()),
  (value) => useSpaceRecords.setState(value)
)
