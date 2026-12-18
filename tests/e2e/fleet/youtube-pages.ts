// Forca fork only (fleet/plans/youtube.md): a local page that copies the parts of YouTube's watch
// page the video panel reads: the player with its response, the chapter list, the "Show transcript"
// button and the transcript panel YouTube fills after a moment. Checked against youtube.com on
// 2026-12-16. It records what Forca did to it in window.__forca* for the test to read.

export type FixtureVideo = {
  id: string
  title: string
  captions: boolean
  /** Videos in the related list beside the player: [id, title]. */
  related?: [string, string][]
  /** The playlist the video plays from, shown beside the player like YouTube does. */
  playlist?: { title: string; videos: [string, string][] }
}

export const FIXTURE_LINES: [string, string][] = [
  ['0:04', 'This is a 3, sloppily written at a low resolution.'],
  ['0:15', 'Your brain has no trouble recognizing it.'],
  ['0:31', 'Now write a program that reads it.'],
  ['0:48', 'That task goes from comically trivial to dauntingly difficult.'],
  ['1:00', 'The network is made of layers of neurons.'],
  ['1:18', 'Each neuron holds a number between zero and one.'],
  ['1:35', 'The last layer has ten neurons, one for each digit.'],
  ['1:50', 'Hidden layers sit in between.'],
  ['2:00', 'Each connection has weights that matter.'],
  ['2:20', 'A weighted sum of the activations feeds the next neuron.'],
  ['2:41', 'A bias says how high the sum must be before it lights up.'],
  ['3:05', 'Learning means finding the right numbers.']
]

const CHAPTERS: [string, string][] = [
  ['0:00', 'The puzzle'],
  ['1:00', 'Layers'],
  ['2:00', 'Weights and biases']
]

export function youtubeFixture(video: FixtureVideo): string {
  const chapters = CHAPTERS.map(
    ([time, title]) =>
      `<ytd-macro-markers-list-item-renderer><div id="details"><h3 class="macro-markers">${title}</h3><div id="time">${time}</div></div></ytd-macro-markers-list-item-renderer>`
  ).join('')
  return `<!doctype html><html><head><title>${video.title} - YouTube</title>
<style>body{margin:0;font:14px sans-serif;background:#0f0f0f;color:#eee}#movie_player{width:100%;aspect-ratio:16/9;background:#223}
ytd-app{display:grid;grid-template-columns:minmax(0,1fr) 400px;column-gap:24px}ytd-app>*{grid-column:1}ytd-app>#secondary{grid-column:2;grid-row:1 / span 4}
ytd-engagement-panel-section-list-renderer{display:block}ytd-engagement-panel-section-list-renderer[visibility="ENGAGEMENT_PANEL_VISIBILITY_HIDDEN"]{display:none}</style></head>
<body><ytd-app><div id="primary"><div id="movie_player"><video></video></div><h1>${video.title}</h1>
<ytd-video-description-transcript-section-renderer><button aria-label="Show transcript">Show transcript</button></ytd-video-description-transcript-section-renderer></div>
<div id="secondary"><div id="panels">
<ytd-engagement-panel-section-list-renderer target-id="engagement-panel-macro-markers-description-chapters" visibility="ENGAGEMENT_PANEL_VISIBILITY_HIDDEN">${chapters}</ytd-engagement-panel-section-list-renderer>
<ytd-engagement-panel-section-list-renderer id="transcript-panel" visibility="ENGAGEMENT_PANEL_VISIBILITY_HIDDEN"><div id="visibility-button"><button aria-label="Close">x</button></div><div id="segments"></div></ytd-engagement-panel-section-list-renderer>
</div><div id="related">Up next${(video.related ?? [])
    .map(
      ([id, title]) =>
        `<ytd-compact-video-renderer><a href="/watch?v=${id}"><img alt="" width="160" height="90"></a><h3 id="video-title">${title}</h3></ytd-compact-video-renderer>`
    )
    .join('')}</div>${
    video.playlist
      ? `<ytd-playlist-panel-renderer><div id="header-description"><h3>${video.playlist.title}</h3></div>${video.playlist.videos
          .map(
            ([id, title]) =>
              `<ytd-playlist-panel-video-renderer><a href="/watch?v=${id}&list=PLfix"><span id="video-title">${title}</span></a></ytd-playlist-panel-video-renderer>`
          )
          .join('')}</ytd-playlist-panel-renderer>`
      : ''
  }</div><div style="height:3000px"></div><ytd-comments id="comments" style="display:block">Comments</ytd-comments>
<button class="ytp-autonav-toggle-button" aria-checked="true">Autoplay</button></ytd-app>
<script>
(function () {
  var lines = ${JSON.stringify(FIXTURE_LINES)};
  var time = 0;
  window.__forcaSeeks = [];
  window.__forcaPanelLeft = null;
  window.__forcaTranscriptOpens = 0;
  var player = document.getElementById('movie_player');
  player.getPlayerResponse = function () {
    return {
      videoDetails: { videoId: ${JSON.stringify(video.id)}, title: ${JSON.stringify(video.title)}, author: 'Fixture Channel', lengthSeconds: '200', shortDescription: 'A fixture video.' },
      captions: { playerCaptionsTracklistRenderer: { captionTracks: ${video.captions ? '[{ languageCode: "en" }]' : '[]'} } }
    };
  };
  var state = 2;
  var rate = 1;
  player.getCurrentTime = function () { return time; };
  player.getPlayerState = function () { return state; };
  player.getPlaybackRate = function () { return rate; };
  // Like YouTube's <video>: a speed change says so, and while playing it reports the time about
  // four times a second.
  var media = player.querySelector('video');
  var report = function (type) { media.dispatchEvent(new Event(type)); };
  player.setPlaybackRate = function (r) { rate = r; report('ratechange'); };
  setInterval(function () { if (state === 1) { report('timeupdate'); } }, 250);
  // The test plays from a time without it counting as a seek.
  window.__forcaPlay = function (t) { time = t; state = 1; report('play'); };
  document.querySelector('.ytp-autonav-toggle-button').addEventListener('click', function (event) {
    event.currentTarget.setAttribute('aria-checked', 'false');
  });
  player.seekTo = function (t) { time = t; window.__forcaSeeks.push(t); };
  // Like YouTube, comments load only once they scroll into view.
  var COMMENTS = [['Loved the drawings', '1.2K'], ['Please make part two', '310'], ['1:18 made it click for me', '95'], ['Best explanation of neurons', '40'], ['Watching for my exam', '12'], ['Great pacing', '3']];
  var commentsBox = document.getElementById('comments');
  window.__forcaCommentLoads = 0;
  new IntersectionObserver(function (entries, observer) {
    if (!entries.some(function (entry) { return entry.isIntersecting; })) { return; }
    observer.disconnect();
    window.__forcaCommentLoads += 1;
    setTimeout(function () {
      commentsBox.innerHTML += COMMENTS.map(function (comment) {
        return '<ytd-comment-thread-renderer><span id="content-text">' + comment[0] + '</span><span id="vote-count-middle">' + comment[1] + '</span></ytd-comment-thread-renderer>';
      }).join('');
    }, 300);
  }).observe(commentsBox);
  var panel = document.getElementById('transcript-panel');
  document.querySelector('ytd-video-description-transcript-section-renderer button').addEventListener('click', function () {
    window.__forcaTranscriptOpens += 1;
    panel.setAttribute('visibility', 'ENGAGEMENT_PANEL_VISIBILITY_EXPANDED');
    window.__forcaPanelLeft = panel.getBoundingClientRect().left;
    setTimeout(function () {
      document.getElementById('segments').innerHTML = lines.map(function (line) {
        return '<transcript-segment-view-model><div class="ytwTranscriptSegmentViewModelTimestamp">' + line[0] + '</div><span role="text">' + line[1] + '</span></transcript-segment-view-model>';
      }).join('');
    }, 300);
  });
  panel.querySelector('#visibility-button button').addEventListener('click', function () {
    panel.setAttribute('visibility', 'ENGAGEMENT_PANEL_VISIBILITY_HIDDEN');
  });
})();
</script></body></html>`
}
