import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest'

const userData = mkdtempSync(join(tmpdir(), 'relay-server-store-'))
vi.mock('electron', () => ({ app: { getPath: () => userData } }))

import { getSavedRelayServer, setSavedRelayServer } from './relay-server-choice'
import {
  parseRelayServerChoice,
  saveRelayServerChoice,
  startLoadingRelayServerChoice,
  whenRelayServerChoiceLoaded
} from './relay-server-store'

const file = join(userData, 'fleet-relay-server.json')

async function loadFile(content: string): Promise<void> {
  writeFileSync(file, content)
  startLoadingRelayServerChoice()
  await whenRelayServerChoiceLoaded()
}

describe('relay server store', () => {
  afterEach(() => setSavedRelayServer(null))
  afterAll(() => rmSync(userData, { recursive: true, force: true }))

  it('still reads files saved before Orca sign-in with my relay existed', async () => {
    await loadFile(JSON.stringify({ choice: { kind: 'orca' } }))
    expect(getSavedRelayServer()).toEqual({ kind: 'orca' })
    const own = {
      kind: 'own',
      signInUrl: 'https://s.example.com',
      relayUrl: 'https://r.example.com'
    }
    await loadFile(JSON.stringify({ choice: own }))
    expect(getSavedRelayServer()).toEqual(own)
  })

  it('saves and reads back Orca sign-in with my relay', async () => {
    const choice = {
      kind: 'orca-sign-in',
      relayUrl: 'https://relay.example.com',
      tokenUrl: 'https://tokens.example.com:8443'
    } as const
    await saveRelayServerChoice(choice)
    expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual({ choice })
    startLoadingRelayServerChoice()
    await whenRelayServerChoiceLoaded()
    expect(getSavedRelayServer()).toEqual(choice)
  })

  it('reads a broken or unknown file as no choice', async () => {
    await loadFile('{not json')
    expect(getSavedRelayServer()).toBeNull()
    await loadFile(JSON.stringify({ choice: { kind: 'orca-sign-in', relayUrl: 'x' } }))
    expect(getSavedRelayServer()).toBeNull()
  })

  it('accepts only the three known shapes from the renderer', () => {
    expect(parseRelayServerChoice({ kind: 'orca' })).toEqual({ kind: 'orca' })
    expect(parseRelayServerChoice({ kind: 'orca-sign-in', relayUrl: 'a', tokenUrl: 'b' })).toEqual({
      kind: 'orca-sign-in',
      relayUrl: 'a',
      tokenUrl: 'b'
    })
    expect(parseRelayServerChoice({ kind: 'orca-sign-in', relayUrl: 'a' })).toBeNull()
    expect(parseRelayServerChoice({ kind: 'other' })).toBeNull()
  })
})
