import { describe, expect, it } from 'vitest'
import { newDesignManifest } from './design-artifact'
import {
  designSlugsInFolder,
  filterDesignListings,
  sortDesignListings,
  type DesignListing
} from './design-library'

function listing(title: string, createdAt: string, roundAt?: string): DesignListing {
  const manifest = newDesignManifest({
    title,
    kind: 'prototype',
    source: { type: 'brief' },
    now: new Date(createdAt)
  })
  return {
    workspaceId: 'repo::/w',
    workspaceName: 'w',
    slug: title.toLowerCase(),
    manifest: roundAt ? { ...manifest, rounds: [{ n: 1, at: roundAt, request: 'x' }] } : manifest
  }
}

describe('design library', () => {
  it('keeps only real design folders', () => {
    const entry = (name: string, isDirectory = true) => ({ name, isDirectory, isSymlink: false })
    expect(
      designSlugsInFolder([
        entry('landing'),
        entry('system'),
        entry('.forca'),
        entry('.cache'),
        entry('notes.md', false),
        entry('pricing')
      ])
    ).toEqual(['landing', 'pricing'])
  })

  it('sorts by the newest round, else by creation time, newest first', () => {
    const old = listing('Old', '2026-01-01T00:00:00Z')
    const revised = listing('Revised', '2026-01-02T00:00:00Z', '2026-03-01T00:00:00Z')
    const fresh = listing('Fresh', '2026-02-01T00:00:00Z')
    expect(sortDesignListings([old, fresh, revised]).map((l) => l.manifest.title)).toEqual([
      'Revised',
      'Fresh',
      'Old'
    ])
  })

  it('filters by text in the title, workspace or folder, and by kind', () => {
    const hotel = listing('Tidewater hotel', '2026-01-01T00:00:00Z')
    const deck = { ...listing('Q3 review', '2026-01-01T00:00:00Z'), workspaceName: 'finance' }
    const deckOfKind = { ...deck, manifest: { ...deck.manifest, kind: 'deck' as const } }
    expect(filterDesignListings([hotel, deckOfKind], ' HOTEL ', null)).toEqual([hotel])
    expect(filterDesignListings([hotel, deckOfKind], 'finance', null)).toEqual([deckOfKind])
    expect(filterDesignListings([hotel, deckOfKind], '', 'deck')).toEqual([deckOfKind])
    expect(filterDesignListings([hotel, deckOfKind], 'hotel', 'deck')).toEqual([])
  })
})
