// Forca fork: loads Brave's ad-blocking engine (adblock-rust, MPL-2.0), prebuilt per platform in
// resources/fleet/adblock/<platform>-<arch>/adblock.node by fleet/adblock/build-engine.sh.
// A packaged build carries only its own platform's file, in Resources/fleet/adblock (LOCAL-339).
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { app } from 'electron'

type Boxed = { readonly __boxed: unique symbol }

/** The native module's exported functions (adblock-rust js/src/lib.rs). */
type AdblockNativeModule = {
  FilterSet_constructor: (debug: boolean) => Boxed
  FilterSet_addFilters: (
    filterSet: Boxed,
    rules: string,
    options: { format?: 'standard' | 'hosts'; permissions?: number }
  ) => unknown
  Engine_constructor: (filterSet: Boxed) => Boxed
  Engine_check: (
    engine: Boxed,
    url: string,
    sourceUrl: string,
    requestType: string,
    method: string,
    debug?: boolean
  ) => boolean | AdblockCheckDetails
  Engine_urlCosmeticResources: (engine: Boxed, url: string) => AdblockUrlCosmetics
  Engine_hiddenClassIdSelectors: (
    engine: Boxed,
    classes: string[],
    ids: string[],
    exceptions: string[]
  ) => string[]
  Engine_serialize: (engine: Boxed) => ArrayBuffer
  Engine_deserialize: (engine: Boxed, data: ArrayBuffer) => null
  Engine_useResources: (engine: Boxed, resources: unknown[]) => null
}

export type AdblockCheckDetails = {
  should_block: boolean
  important: boolean
  /** A data: URL to load instead of the request (a `redirect` rule). */
  redirect?: string | null
  /** The request's address with tracking parameters removed (a `removeparam` rule). */
  rewritten_url?: string | null
}

export type AdblockUrlCosmetics = {
  hide_selectors: string[]
  procedural_actions: string[]
  exceptions: string[]
  injected_script: string
  generichide: boolean
}

let loaded: AdblockNativeModule | null | undefined

/**
 * Where this computer's engine file is. A packaged build has only its own platform's file, in
 * Resources/fleet/adblock (electron-builder extraResources); a run from source picks it by folder.
 */
export function adblockNativePath(): string {
  if (app.isPackaged) {
    return join(process.resourcesPath, 'fleet', 'adblock', 'adblock.node')
  }
  return join(
    app.getAppPath(),
    'resources',
    'fleet',
    'adblock',
    `${process.platform}-${process.arch}`,
    'adblock.node'
  )
}

/** The engine module, or null when this build has none for this computer. */
export function loadAdblockNative(): AdblockNativeModule | null {
  if (loaded !== undefined) {
    return loaded
  }
  const path = adblockNativePath()
  if (!existsSync(path)) {
    console.warn('[adblock] no engine for this computer:', path)
    loaded = null
    return null
  }
  try {
    const module = { exports: {} as AdblockNativeModule }
    process.dlopen(module, path)
    loaded = module.exports
  } catch (error) {
    console.warn('[adblock] engine failed to load:', error)
    loaded = null
  }
  return loaded
}

/** One compiled engine: Brave's `Engine` with typed calls. */
export class AdblockEngine {
  private constructor(
    private readonly native: AdblockNativeModule,
    private readonly boxed: Boxed
  ) {}

  /** Builds an engine from filter list texts. `trusted` lists may use trusted page scripts. */
  static fromLists(
    native: AdblockNativeModule,
    lists: { text: string; trusted: boolean }[]
  ): AdblockEngine {
    const filterSet = native.FilterSet_constructor(false)
    for (const list of lists) {
      native.FilterSet_addFilters(filterSet, list.text, { permissions: list.trusted ? 1 : 0 })
    }
    return new AdblockEngine(native, native.Engine_constructor(filterSet))
  }

  static fromSaved(native: AdblockNativeModule, data: ArrayBuffer): AdblockEngine {
    const engine = new AdblockEngine(
      native,
      native.Engine_constructor(native.FilterSet_constructor(false))
    )
    native.Engine_deserialize(engine.boxed, data)
    return engine
  }

  useResources(resources: unknown[]): void {
    this.native.Engine_useResources(this.boxed, resources)
  }

  shouldBlock(url: string, sourceUrl: string, type: string, method: string): boolean {
    return this.native.Engine_check(this.boxed, url, sourceUrl, type, method) === true
  }

  /** The full answer, with any redirect. Slower, so asked only once a request is blocked. */
  details(url: string, sourceUrl: string, type: string, method: string): AdblockCheckDetails {
    const result = this.native.Engine_check(this.boxed, url, sourceUrl, type, method, true)
    return typeof result === 'boolean' ? { should_block: result, important: false } : result
  }

  cosmetics(url: string): AdblockUrlCosmetics {
    return this.native.Engine_urlCosmeticResources(this.boxed, url)
  }

  classIdSelectors(classes: string[], ids: string[], exceptions: string[]): string[] {
    return this.native.Engine_hiddenClassIdSelectors(this.boxed, classes, ids, exceptions)
  }

  serialize(): ArrayBuffer {
    return this.native.Engine_serialize(this.boxed)
  }
}
