// Forca fork: runtime methods for the video panel's AI summary, "Find a moment", sponsor segments,
// translated lines, "What viewers say", hidden reads and playlists (fleet/plans/youtube.md, steps 2
// to 6), and notes kept in a file per video.
// The model runs on this host with the user's Claude sign-in, and only when a video panel opens.
import { defineMethod, notShared, type RpcContext } from '../../core'
import {
  FleetVideoCommentsParams,
  FleetVideoFindMomentsParams,
  FleetVideoNotesReadParams,
  FleetVideoNotesWriteParams,
  FleetVideoPlaylistParams,
  FleetVideoReadHiddenParams,
  FleetVideoSegmentsParams,
  FleetVideoSummarizeParams,
  FleetVideoTranslateParams
} from '../../../../../shared/rpc-contract/fleet/fleet-video-params'
import { findVideoMoments } from '../../../../fleet/video/video-moments'
import {
  sumUpVideoComments,
  sumUpVideoPlaylist,
  translateVideoLines
} from '../../../../fleet/video/video-extras'
import { readVideoHiddenOnHost } from '../../../../fleet/video/video-hidden-port'
import { readVideoNotes, writeVideoNotes } from '../../../../fleet/video/video-notes-files'
import { lookupVideoSegments } from '../../../../fleet/video/video-segments'
import { summarizeVideo } from '../../../../fleet/video/video-summary'
import type { TabChatHost } from '../../../../fleet/tab-chat/tab-chat-ask'

/** The user's Claude sign-in and environment on this host. */
function modelHost(context: RpcContext): TabChatHost {
  return {
    getSettings: () => context.runtime.parts.host.requireStore().getSettings(),
    getAgentEnvironment: () =>
      context.runtime.parts.host.accounts.getCommitMessageAgentEnvironment()
  }
}

export const FLEET_VIDEO_METHODS = [
  defineMethod({
    name: 'fleetVideo.summarize',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetVideoSummarizeParams,
    handler: async (request, context) =>
      summarizeVideo(
        {
          getSettings: () => context.runtime.parts.host.requireStore().getSettings(),
          getAgentEnvironment: () =>
            context.runtime.parts.host.accounts.getCommitMessageAgentEnvironment()
        },
        request,
        context.signal
      )
  }),
  defineMethod({
    name: 'fleetVideo.findMoments',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetVideoFindMomentsParams,
    handler: async (request, context) =>
      findVideoMoments(
        {
          getSettings: () => context.runtime.parts.host.requireStore().getSettings(),
          getAgentEnvironment: () =>
            context.runtime.parts.host.accounts.getCommitMessageAgentEnvironment()
        },
        request,
        context.signal
      )
  }),
  defineMethod({
    name: 'fleetVideo.segments',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetVideoSegmentsParams,
    handler: async (request, context) => lookupVideoSegments(request.videoId, context.signal)
  }),
  defineMethod({
    name: 'fleetVideo.translate',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetVideoTranslateParams,
    handler: async (request, context) =>
      translateVideoLines(modelHost(context), request, context.signal)
  }),
  defineMethod({
    name: 'fleetVideo.comments',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetVideoCommentsParams,
    handler: async (request, context) =>
      sumUpVideoComments(modelHost(context), request, context.signal)
  }),
  defineMethod({
    name: 'fleetVideo.readHidden',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetVideoReadHiddenParams,
    handler: async (request) => readVideoHiddenOnHost(request.partition, request.videoId)
  }),
  defineMethod({
    name: 'fleetVideo.playlist',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetVideoPlaylistParams,
    handler: async (request, context) =>
      sumUpVideoPlaylist(modelHost(context), request, context.signal)
  }),
  defineMethod({
    name: 'fleetVideo.notesRead',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetVideoNotesReadParams,
    handler: async (request) => ({ notes: await readVideoNotes(request.videoId) })
  }),
  defineMethod({
    name: 'fleetVideo.notesWrite',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetVideoNotesWriteParams,
    handler: async (request) => ({ ok: await writeVideoNotes(request.videoId, request.notes) })
  })
]
