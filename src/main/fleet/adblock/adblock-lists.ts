// Forca fork: downloads Brave's list catalog, the chosen filter lists and the page-script files,
// keeps them on disk, and builds the engines in a worker thread (a build takes about 2 seconds).
import { createHash } from 'node:crypto'
import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Worker } from 'node:worker_threads'
import { app, net } from 'electron'
import type {
  AdblockCatalogEntry,
  AdblockSource
} from '../../../shared/fleet/adblock/adblock-types'

const CATALOG_URL =
  process.env.FORCA_ADBLOCK_CATALOG_URL ??
  'https://raw.githubusercontent.com/brave/adblock-resources/master/filter_lists/list_catalog.json'
/** uBlock Origin's page scripts and stand-in files, as Brave packs them. Kept as data (GPL-3.0). */
const RESOURCES_URL =
  process.env.FORCA_ADBLOCK_RESOURCES_URL ??
  'https://raw.githubusercontent.com/brave/adblock-resources/master/dist/resources.json'
const DOWNLOAD_TIMEOUT_MS = 60_000
/** A list downloaded more recently than this is used as it is. */
const FRESH_MS = 20 * 60 * 60_000

/** End-to-end runs download nothing unless a test gives its own catalog. */
export function adblockListsReachable(): boolean {
  const e2e = process.env.ORCA_E2E_HEADLESS === '1' || process.env.ORCA_E2E_HEADFUL === '1'
  return !e2e || process.env.FORCA_ADBLOCK_CATALOG_URL !== undefined
}

export function adblockDir(): string {
  return join(app.getPath('userData'), 'forca-adblock')
}

function listPath(url: string): string {
  const name = createHash('sha256').update(url).digest('hex').slice(0, 24)
  return join(adblockDir(), 'lists', `${name}.txt`)
}

async function writeAtomic(path: string, data: string | Uint8Array): Promise<void> {
  await writeFile(`${path}.tmp`, data)
  await rename(`${path}.tmp`, path)
}

async function download(url: string): Promise<string> {
  const response = await net.fetch(url, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) })
  if (!response.ok) {
    throw new Error(`${response.status} for ${url}`)
  }
  return response.text()
}

async function isFresh(path: string): Promise<boolean> {
  try {
    return Date.now() - (await stat(path)).mtimeMs < FRESH_MS
  } catch {
    return false
  }
}

/** Downloads a file unless a fresh copy is on disk; an old copy is kept when the download fails. */
async function cachedDownload(url: string, path: string, force: boolean): Promise<string | null> {
  if (!force && (await isFresh(path))) {
    return readFile(path, 'utf8')
  }
  try {
    const text = await download(url)
    await writeAtomic(path, text)
    return text
  } catch (error) {
    console.warn('[adblock] download failed:', url, error)
    return readFile(path, 'utf8').catch(() => null)
  }
}

export async function ensureAdblockDirs(): Promise<void> {
  await mkdir(join(adblockDir(), 'lists'), { recursive: true })
}

export async function readCachedCatalog(): Promise<AdblockCatalogEntry[] | null> {
  try {
    return parseCatalog(JSON.parse(await readFile(join(adblockDir(), 'catalog.json'), 'utf8')))
  } catch {
    return null
  }
}

function parseCatalog(value: unknown): AdblockCatalogEntry[] {
  if (!Array.isArray(value)) {
    throw new Error('the list catalog is not a list')
  }
  return value.filter(
    (entry): entry is AdblockCatalogEntry =>
      Boolean(entry) &&
      typeof entry.uuid === 'string' &&
      typeof entry.title === 'string' &&
      Array.isArray(entry.sources)
  )
}

export async function fetchCatalog(force: boolean): Promise<AdblockCatalogEntry[]> {
  const text = await cachedDownload(CATALOG_URL, join(adblockDir(), 'catalog.json'), force)
  if (!text) {
    throw new Error('Brave’s list catalog could not be downloaded')
  }
  return parseCatalog(JSON.parse(text))
}

export async function fetchResources(force: boolean): Promise<unknown[]> {
  const text = await cachedDownload(RESOURCES_URL, join(adblockDir(), 'resources.json'), force)
  if (!text) {
    return []
  }
  try {
    const parsed: unknown = JSON.parse(text)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export async function readCachedResources(): Promise<unknown[]> {
  try {
    const parsed: unknown = JSON.parse(await readFile(join(adblockDir(), 'resources.json'), 'utf8'))
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export type DownloadedList = { path: string; trusted: boolean }

/** Gets every list on disk; lists that never downloaded are left out. */
export async function fetchLists(
  sources: AdblockSource[],
  force: boolean
): Promise<{ lists: DownloadedList[]; failed: number }> {
  let failed = 0
  const lists = await Promise.all(
    sources.map(async (source): Promise<DownloadedList | null> => {
      const path = listPath(source.url)
      const text = await cachedDownload(source.url, path, force)
      if (text === null) {
        failed += 1
        return null
      }
      return { path, trusted: source.trusted }
    })
  )
  return { lists: lists.filter((list): list is DownloadedList => list !== null), failed }
}

export type BuildInput = {
  nativePath: string
  others: DownloadedList[]
  all: DownloadedList[]
  myFilters: string
}

export type BuildOutput = { others: ArrayBuffer; all: ArrayBuffer; ruleCount: number }

// Plain CommonJS run with eval, so the build needs no extra bundle. It reads the lists itself and
// sends back the two saved engines.
const WORKER_SOURCE = `
const { parentPort, workerData } = require('node:worker_threads')
const { readFileSync } = require('node:fs')
const native = { exports: {} }
process.dlopen(native, workerData.nativePath)
const b = native.exports
let ruleCount = 0
function build(lists, extra) {
  const set = b.FilterSet_constructor(false)
  for (const list of lists) {
    const text = readFileSync(list.path, 'utf8')
    ruleCount += text.split('\\n').filter((line) => line && !line.startsWith('!')).length
    b.FilterSet_addFilters(set, text, { permissions: list.trusted ? 1 : 0 })
  }
  if (extra) {
    b.FilterSet_addFilters(set, extra, { permissions: 0 })
  }
  return b.Engine_serialize(b.Engine_constructor(set))
}
const others = build(workerData.others, '')
const all = build(workerData.all, workerData.myFilters)
parentPort.postMessage({ others, all, ruleCount }, [others, all])
`

export function buildEnginesInWorker(input: BuildInput): Promise<BuildOutput> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(WORKER_SOURCE, { eval: true, workerData: input })
    worker.once('message', (output: BuildOutput) => {
      resolve(output)
      void worker.terminate()
    })
    worker.once('error', reject)
    worker.once('exit', (code) => {
      if (code !== 0) {
        reject(new Error(`the engine build stopped (${code})`))
      }
    })
  })
}

export async function saveEngines(output: BuildOutput, key: string): Promise<void> {
  const dir = adblockDir()
  await writeAtomic(join(dir, 'engine-others.dat'), new Uint8Array(output.others))
  await writeAtomic(join(dir, 'engine-all.dat'), new Uint8Array(output.all))
  await writeAtomic(
    join(dir, 'engine.json'),
    JSON.stringify({ key, updatedAt: Date.now(), ruleCount: output.ruleCount })
  )
}

export type SavedEngines = {
  others: ArrayBuffer
  all: ArrayBuffer
  key: string
  updatedAt: number
  ruleCount: number
}

function toArrayBuffer(buffer: Buffer): ArrayBuffer {
  const copy = new ArrayBuffer(buffer.byteLength)
  new Uint8Array(copy).set(buffer)
  return copy
}

export async function readSavedEngines(): Promise<SavedEngines | null> {
  const dir = adblockDir()
  try {
    const meta = JSON.parse(await readFile(join(dir, 'engine.json'), 'utf8')) as Record<
      string,
      unknown
    >
    if (typeof meta.key !== 'string' || typeof meta.updatedAt !== 'number') {
      return null
    }
    const [others, all] = await Promise.all([
      readFile(join(dir, 'engine-others.dat')),
      readFile(join(dir, 'engine-all.dat'))
    ])
    return {
      others: toArrayBuffer(others),
      all: toArrayBuffer(all),
      key: meta.key,
      updatedAt: meta.updatedAt,
      ruleCount: typeof meta.ruleCount === 'number' ? meta.ruleCount : 0
    }
  } catch {
    return null
  }
}
