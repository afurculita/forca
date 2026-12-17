import {
  buildLinkHaikuPrompt,
  parseLinkHaikuReply,
  type LinkHaikuRequest,
  type LinkHaikuResult
} from '../../../shared/fleet/link-haiku-prompt'
import { runHaiku, type TabChatHost } from '../tab-chat/tab-chat-ask'

/**
 * Forca fork (fleet/plans/link-routing.md, step 7, "ask Haiku"): which space an unsure link
 * belongs to. Runs the Claude CLI on Haiku with the user's own sign-in, like the tab chat.
 */

const LANE = 'fleet-link-routing'

export async function askHaikuForLink(
  host: TabChatHost,
  request: LinkHaikuRequest,
  signal?: AbortSignal
): Promise<LinkHaikuResult> {
  // E2E only: Haiku's reply ("name:<space>" picks that space), so the test runs no model.
  const fake = process.env.FORCA_LINK_HAIKU_FAKE
  if (fake?.startsWith('name:')) {
    const space = request.spaces.find((entry) => entry.name === fake.slice('name:'.length))
    return { spaceId: space?.id ?? null }
  }
  const raw =
    fake !== undefined ? fake : await runHaiku(host, LANE, buildLinkHaikuPrompt(request), signal)
  return parseLinkHaikuReply(raw, request.spaces)
}
