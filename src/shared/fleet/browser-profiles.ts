/** A site with sign-in cookies in a browser profile: its registrable domain and how many cookies. */
export type ForcaProfileSite = { site: string; cookies: number }

export type ForcaCopySignInsArgs = {
  fromProfileId: string
  toProfileId: string
  /** Registrable domains to copy; null copies every site. */
  sites: string[] | null
}

export type ForcaCopySignInsResult =
  | { ok: true; copied: number; skipped: number; sites: number }
  | { ok: false; message: string }

export type ForcaBrowserProfilesApi = {
  /** Sites with cookies in one of this computer's profiles, most cookies first. */
  listSites: (profileId: string) => Promise<ForcaProfileSite[]>
  /** Copies cookies from one profile's jar to another's, as they are now. */
  copySignIns: (args: ForcaCopySignInsArgs) => Promise<ForcaCopySignInsResult>
}

export const FORCA_BROWSER_PROFILE_CHANNELS = {
  listSites: 'fleet:browserProfiles:listSites',
  copySignIns: 'fleet:browserProfiles:copySignIns'
} as const
