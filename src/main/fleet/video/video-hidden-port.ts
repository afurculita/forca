// Forca fork: the hidden video read for `fleetVideo.readHidden` (fleet/plans/youtube.md, step 6).
// The runtime methods also run in a plain-Node backend with no Electron, so they reach the reader
// through this port. The desktop app plugs the real one in at startup (`installFleet`); anywhere
// else the read finds nothing and the card says so.
import type { VideoHiddenReply } from '../../../shared/fleet/video/video-playlist'

type HiddenVideoReader = (partition: string, videoId: string) => Promise<VideoHiddenReply>

let reader: HiddenVideoReader | null = null

export function setHiddenVideoReader(next: HiddenVideoReader): void {
  reader = next
}

export function readVideoHiddenOnHost(
  partition: string,
  videoId: string
): Promise<VideoHiddenReply> {
  return reader ? reader(partition, videoId) : Promise.resolve({ video: null })
}
