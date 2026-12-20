import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

// Each artifact is two files in DATA_DIR/artifacts: <slug>.json (what it is) and <slug>.content
// (the file as shared). All metadata is also kept in memory, so lists need no disk reads.

export type ContentType = 'text/html' | 'text/markdown'

export type WriteBody = {
  content: string
  contentType: ContentType
  fileName: string
  title: string | null
}

export type StoredArtifact = {
  version: 1
  slug: string
  ownerId: string
  title: string | null
  originalFileName: string | null
  sourceContentType: ContentType
  createdAt: string
  updatedAt: string
  expiresAt: string
  byteSize: number
  editTokenHash: string
  // A create's answer kept for a day, so a retry with the same Idempotency-Key gets it again.
  create: { keyHash: string; bodyHash: string; editToken: string; until: number } | null
}

const IDEMPOTENCY_MS = 24 * 60 * 60 * 1000
const SLUG_PATTERN = /^[A-Za-z0-9_-]{8,64}$/

export function hashText(text: string): string {
  return createHash('sha256').update(text).digest('hex')
}

export function sameHash(left: string, right: string): boolean {
  const a = Buffer.from(left)
  const b = Buffer.from(right)
  return a.length === b.length && timingSafeEqual(a, b)
}

export function bodyHash(body: WriteBody): string {
  return hashText(JSON.stringify([body.content, body.contentType, body.fileName, body.title]))
}

function isStoredArtifact(value: unknown): value is StoredArtifact {
  if (!value || typeof value !== 'object') {
    return false
  }
  const record: Record<string, unknown> = { ...value }
  return (
    record.version === 1 &&
    typeof record.slug === 'string' &&
    SLUG_PATTERN.test(record.slug) &&
    typeof record.ownerId === 'string' &&
    typeof record.editTokenHash === 'string' &&
    typeof record.expiresAt === 'string'
  )
}

export class ArtifactStore {
  private readonly dir: string
  private readonly items = new Map<string, StoredArtifact>()

  constructor(
    dataDir: string,
    private readonly retentionMs: number,
    private readonly now: () => number = Date.now
  ) {
    this.dir = join(dataDir, 'artifacts')
    mkdirSync(this.dir, { recursive: true })
    // Fail at start, not on the first share, when the volume is not writable.
    const probe = join(this.dir, '.write-check')
    writeFileSync(probe, String(this.now()))
    unlinkSync(probe)
    for (const name of readdirSync(this.dir)) {
      if (!name.endsWith('.json')) {
        continue
      }
      try {
        const parsed: unknown = JSON.parse(readFileSync(join(this.dir, name), 'utf8'))
        if (isStoredArtifact(parsed)) {
          this.items.set(parsed.slug, parsed)
        }
      } catch {
        console.error(`artifacts: skipping unreadable ${name}`)
      }
    }
  }

  get(slug: string): StoredArtifact | null {
    return this.items.get(slug) ?? null
  }

  /** The owner's artifacts, newest first. */
  listFor(ownerId: string): StoredArtifact[] {
    return [...this.items.values()]
      .filter((item) => item.ownerId === ownerId)
      .sort((a, b) =>
        a.createdAt === b.createdAt
          ? b.slug.localeCompare(a.slug)
          : b.createdAt.localeCompare(a.createdAt)
      )
  }

  /** A create this owner already made with this Idempotency-Key, if it is still kept. */
  findCreate(ownerId: string, idempotencyKey: string): StoredArtifact | null {
    const keyHash = hashText(`${ownerId}\0${idempotencyKey}`)
    const time = this.now()
    for (const item of this.items.values()) {
      if (
        item.ownerId === ownerId &&
        item.create &&
        item.create.until > time &&
        sameHash(item.create.keyHash, keyHash)
      ) {
        return item
      }
    }
    return null
  }

  /** Reserves the slug in memory before any await, so a parallel retry finds it. */
  async create(
    ownerId: string,
    body: WriteBody,
    idempotencyKey: string | null
  ): Promise<{ item: StoredArtifact; editToken: string }> {
    let slug = randomBytes(9).toString('base64url')
    while (this.items.has(slug)) {
      slug = randomBytes(9).toString('base64url')
    }
    const editToken = `fae_${randomBytes(32).toString('base64url')}`
    const at = new Date(this.now()).toISOString()
    const item: StoredArtifact = {
      version: 1,
      slug,
      ownerId,
      ...this.describe(body),
      createdAt: at,
      updatedAt: at,
      expiresAt: new Date(this.now() + this.retentionMs).toISOString(),
      editTokenHash: hashText(editToken),
      create: idempotencyKey
        ? {
            keyHash: hashText(`${ownerId}\0${idempotencyKey}`),
            bodyHash: bodyHash(body),
            editToken,
            until: this.now() + IDEMPOTENCY_MS
          }
        : null
    }
    this.items.set(slug, item)
    try {
      await this.writeFiles(item, body.content)
    } catch (error) {
      this.items.delete(slug)
      throw error
    }
    return { item, editToken }
  }

  async update(previous: StoredArtifact, body: WriteBody): Promise<StoredArtifact> {
    const item: StoredArtifact = {
      ...previous,
      ...this.describe(body),
      updatedAt: new Date(this.now()).toISOString(),
      expiresAt: new Date(this.now() + this.retentionMs).toISOString()
    }
    await this.writeFiles(item, body.content)
    this.items.set(item.slug, item)
    return item
  }

  async remove(slug: string): Promise<void> {
    this.items.delete(slug)
    for (const file of [`${slug}.json`, `${slug}.content`]) {
      await unlink(join(this.dir, file)).catch(() => {})
    }
  }

  readContent(slug: string): Promise<string> {
    return readFile(join(this.dir, `${slug}.content`), 'utf8')
  }

  /** Removes artifacts long past expiry and forgets old create answers. */
  async sweep(purgeAfterMs: number): Promise<void> {
    const time = this.now()
    for (const item of this.items.values()) {
      if (Date.parse(item.expiresAt) + purgeAfterMs <= time) {
        await this.remove(item.slug)
      } else if (item.create && item.create.until <= time) {
        const next = { ...item, create: null }
        this.items.set(item.slug, next)
        await this.writeJson(next)
      }
    }
  }

  private describe(body: WriteBody) {
    return {
      title: body.title,
      originalFileName: body.fileName,
      sourceContentType: body.contentType,
      byteSize: Buffer.byteLength(body.content, 'utf8')
    }
  }

  private async writeFiles(item: StoredArtifact, content: string): Promise<void> {
    await this.writeAtomic(`${item.slug}.content`, content)
    await this.writeJson(item)
  }

  private writeJson(item: StoredArtifact): Promise<void> {
    return this.writeAtomic(`${item.slug}.json`, JSON.stringify(item))
  }

  private async writeAtomic(name: string, text: string): Promise<void> {
    const target = join(this.dir, name)
    const temp = `${target}.${randomBytes(6).toString('hex')}.tmp`
    await writeFile(temp, text, { mode: 0o600 })
    await rename(temp, target)
  }
}
