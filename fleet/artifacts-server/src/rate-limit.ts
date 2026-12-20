import { HttpError } from './http.js'

// Fixed one-hour windows per profile, in memory: a restart forgets them, which is fine.

const WINDOW_SECONDS = 3600

type Window = { start: number; count: number }

export class RateLimit {
  private readonly windows = new Map<string, Window>()

  constructor(
    private readonly limit: number,
    private readonly message: string,
    private readonly now: () => number = Date.now
  ) {}

  /** Counts one request, or throws the 429 the Mac reads (artifact-cloud-rate-limit.ts). */
  take(ownerId: string): void {
    const time = this.now()
    const windowMs = WINDOW_SECONDS * 1000
    let window = this.windows.get(ownerId)
    if (!window || time - window.start >= windowMs) {
      window = { start: time, count: 0 }
      this.windows.set(ownerId, window)
      this.forgetOld(time, windowMs)
    }
    if (window.count >= this.limit) {
      const resetMs = window.start + windowMs
      const retryAfterSeconds = Math.max(1, Math.ceil((resetMs - time) / 1000))
      throw new HttpError(
        429,
        'artifact_rate_limited',
        {
          message: this.message,
          retryAfterSeconds,
          resetAt: new Date(resetMs).toISOString(),
          scope: 'account',
          limit: this.limit,
          windowSeconds: WINDOW_SECONDS
        },
        { 'retry-after': String(retryAfterSeconds) }
      )
    }
    window.count += 1
  }

  private forgetOld(time: number, windowMs: number): void {
    if (this.windows.size < 1000) {
      return
    }
    for (const [owner, window] of this.windows) {
      if (time - window.start >= windowMs) {
        this.windows.delete(owner)
      }
    }
  }
}
