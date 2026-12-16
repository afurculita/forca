// Forca fork: runtime methods for the video panel's AI summary, "Find a moment" and sponsor
// segments (fleet/plans/youtube.md, steps 2 to 4).
// The model runs on this host with the user's Claude sign-in, and only when a video panel opens.
import { defineMethod, notShared } from '../../core'
import {
  FleetVideoFindMomentsParams,
  FleetVideoSegmentsParams,
  FleetVideoSummarizeParams
} from '../../../../../shared/rpc-contract/fleet/fleet-video-params'
import { findVideoMoments } from '../../../../fleet/video/video-moments'
import { lookupVideoSegments } from '../../../../fleet/video/video-segments'
import { summarizeVideo } from '../../../../fleet/video/video-summary'

export const FLEET_VIDEO_METHODS = [
  defineMethod({
    name: 'fleetVideo.summarize',
    ...notShared('workspace'),
    params: FleetVideoSummarizeParams,
    handler: async (request, context) =>
      summarizeVideo(
        {
          getSettings: () => context.runtime.requireStore().getSettings(),
          getAgentEnvironment: () => context.runtime.getCommitMessageAgentEnvironmentResolvers()
        },
        request,
        context.signal
      )
  }),
  defineMethod({
    name: 'fleetVideo.findMoments',
    ...notShared('workspace'),
    params: FleetVideoFindMomentsParams,
    handler: async (request, context) =>
      findVideoMoments(
        {
          getSettings: () => context.runtime.requireStore().getSettings(),
          getAgentEnvironment: () => context.runtime.getCommitMessageAgentEnvironmentResolvers()
        },
        request,
        context.signal
      )
  }),
  defineMethod({
    name: 'fleetVideo.segments',
    ...notShared('workspace'),
    params: FleetVideoSegmentsParams,
    handler: async (request, context) => lookupVideoSegments(request.videoId, context.signal)
  })
]
