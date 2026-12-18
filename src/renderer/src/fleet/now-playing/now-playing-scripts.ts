// Forca fork: the scripts Forca runs in a page to read and control its video or audio
// (fleet/plans/media-player.md, step 1). They run in the page's main frame, so players inside
// other sites' frames are not seen.
import type { MiniPlayerCommand } from '../../../../shared/fleet/mini-player/mini-player'
import type { NowPlayingCommand } from './now-playing-model'

// Why: Chromium has no way to ask which media session actions a page set. Forca wraps
// setActionHandler the first time it reads a page, so actions set after that can be called later
// (YouTube sets them again for each video).
const SETUP = `
var np = window.__forcaNowPlaying
if (!np) {
  np = window.__forcaNowPlaying = { handlers: {} }
  var session = navigator.mediaSession
  if (session && session.setActionHandler) {
    var set = session.setActionHandler.bind(session)
    session.setActionHandler = function (action, handler) {
      np.handlers[action] = handler || null
      return set(action, handler)
    }
  }
}
function score(el) {
  return (el.paused ? 0 : 8) + (el.currentTime > 0 ? 4 : 0) + (el.muted ? 0 : 2) +
    (el.tagName === 'VIDEO' && el.videoWidth > 0 ? 1 : 0)
}
function pick() {
  var list = Array.prototype.slice.call(document.querySelectorAll('video, audio'))
  list.sort(function (a, b) { return score(b) - score(a) })
  return list[0] || null
}
`

/** Reads the page's main video or audio element and its media session. */
export const NOW_PLAYING_READ_SCRIPT = `(function () {
  try {
${SETUP}
    var el = pick()
    if (!el) { return null }
    var meta = navigator.mediaSession && navigator.mediaSession.metadata
    var art = meta && meta.artwork && meta.artwork.length ? meta.artwork[meta.artwork.length - 1].src : null
    var actions = Object.keys(np.handlers).filter(function (key) { return !!np.handlers[key] })
    return {
      title: (meta && meta.title) || document.title,
      artist: (meta && meta.artist) || '',
      album: (meta && meta.album) || '',
      artwork: art,
      kind: el.tagName === 'VIDEO' && el.videoWidth > 0 ? 'video' : 'audio',
      paused: el.paused,
      ended: el.ended,
      time: el.currentTime,
      duration: isFinite(el.duration) ? el.duration : null,
      rate: el.playbackRate,
      volume: el.volume,
      muted: el.muted,
      actions: actions,
      pip: document.pictureInPictureElement === el
    }
  } catch (error) {
    return null
  }
})()`

/** Runs one command on the page's main element. Resolves true when it did something. */
export function nowPlayingCommandScript(command: NowPlayingCommand): string {
  return `(async function () {
  try {
${SETUP}
    var cmd = ${JSON.stringify(command)}
    var el = pick()
    if (!el) { return false }
    function call(action) {
      var handler = np.handlers[action]
      if (!handler) { return false }
      handler({ action: action })
      return true
    }
    function click(selector) {
      var button = document.querySelector(selector)
      if (!button) { return false }
      button.click()
      return true
    }
    switch (cmd.type) {
      case 'play': await el.play(); return true
      case 'pause': el.pause(); return true
      case 'toggle': if (el.paused) { await el.play() } else { el.pause() } return true
      case 'next': return call('nexttrack') || click('.ytp-next-button')
      case 'previous':
        if (call('previoustrack') || click('.ytp-prev-button')) { return true }
        el.currentTime = 0
        return true
      case 'seekTo':
        el.currentTime = Math.max(0, isFinite(el.duration) ? Math.min(cmd.time, el.duration) : cmd.time)
        return true
      case 'seekBy': el.currentTime = Math.max(0, el.currentTime + cmd.seconds); return true
      case 'rate': el.playbackRate = Math.min(16, Math.max(0.0625, cmd.rate)); return true
      case 'volume': el.volume = Math.min(1, Math.max(0, cmd.volume)); return true
      case 'mute': el.muted = cmd.muted; return true
      case 'reveal': el.scrollIntoView({ block: 'center' }); return true
      case 'pip':
        if (document.pictureInPictureElement) { await document.exitPictureInPicture() }
        else { await el.requestPictureInPicture() }
        return true
    }
    return false
  } catch (error) {
    return false
  }
})()`
}

/**
 * What the mini player's ⋯ menu shows (fleet/plans/media-player.md, step 4): subtitles, quality
 * and loop. Subtitles and quality come from YouTube's own player; other sites give null and [].
 */
export const MINI_EXTRAS_READ_SCRIPT = `(function () {
  try {
${SETUP}
    var el = pick()
    var player = document.getElementById('movie_player')
    var hasPlayer = !!(player && typeof player.getAvailableQualityLevels === 'function')
    var cc = document.querySelector('.ytp-subtitles-button')
    var ccShown = !!cc && getComputedStyle(cc).display !== 'none'
    return {
      captions: ccShown ? cc.getAttribute('aria-pressed') === 'true' : null,
      quality: hasPlayer ? player.getPlaybackQuality() || null : null,
      qualities: hasPlayer
        ? player.getAvailableQualityLevels().filter(function (q) { return q !== 'auto' })
        : [],
      loop: !!(el && el.loop)
    }
  } catch (error) {
    return null
  }
})()`

/** Runs a ⋯ menu command (subtitles, quality, loop). Resolves true when it did something. */
export function miniExtraCommandScript(
  command: Extract<MiniPlayerCommand, { type: 'captions' | 'quality' | 'loop' }>
): string {
  return `(function () {
  try {
${SETUP}
    var cmd = ${JSON.stringify(command)}
    var el = pick()
    var player = document.getElementById('movie_player')
    if (cmd.type === 'captions') {
      var cc = document.querySelector('.ytp-subtitles-button')
      if (!cc) { return false }
      cc.click()
      return true
    }
    if (cmd.type === 'quality') {
      if (!player || typeof player.setPlaybackQualityRange !== 'function') { return false }
      player.setPlaybackQualityRange(cmd.level, cmd.level)
      return true
    }
    if (cmd.type === 'loop') {
      if (!el) { return false }
      el.loop = cmd.on
      return true
    }
    return false
  } catch (error) {
    return false
  }
})()`
}
