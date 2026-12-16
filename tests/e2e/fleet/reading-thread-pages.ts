import { createServer, type Server } from 'node:http'

// Forca fork only (fleet/plans/reading-mode.md, "Threads built"): local pages that copy the markup
// of a Hacker News item page and a Reddit post page (not real content), for reading-thread.spec.ts.
// Each comment's text starts with "C<n>." so the test can find it in the page and in the view.

export const HN_TITLE = 'Why calm pages win'

const words = (n: number): string =>
  'Reading is easier when the page is quiet and the words get room to breathe, '.repeat(n).trim()

/** depth, author, extra text. C1 has paragraphs, a link, a quote and code; poster is the OP. */
const HN_TREE: [number, string, string][] = [
  [0, 'alice', ''],
  [1, 'poster', 'Thanks, that is what I meant.'],
  [2, 'bob', ''],
  [3, 'carol', ''],
  [4, 'dan', ''],
  [5, 'eve', ''],
  [6, 'fay', 'This is as deep as it goes.'],
  [1, 'gus', ''],
  [0, 'hal', 'ANSWER: turn off the motion and pick one column.'],
  [1, 'ivy', 'FOLDME +1'],
  [1, 'jon', 'FOLDME same here'],
  [1, 'kim', ''],
  [2, 'lou', ''],
  [3, 'max', ''],
  [0, 'ned', 'VIEWA short lines help most.'],
  [1, 'oli', ''],
  [2, 'pam', ''],
  [0, 'quin', 'VIEWB long walks help more than any font.'],
  [1, 'poster', 'Walks are good, but this is about screens.'],
  [2, 'quin', ''],
  [3, 'rob', ''],
  [0, 'sue', 'VIEWA a calm serif is enough.'],
  [0, 'tom', ''],
  [1, 'uma', ''],
  [2, 'vic', ''],
  [0, 'wes', ''],
  [1, 'xia', ''],
  [0, 'yan', ''],
  [1, 'zed', ''],
  [0, 'abe', 'The last comment on this page.']
]

function hnText(n: number, extra: string): string {
  if (n === 1) {
    return (
      'C1. Stay curious.<p>One of the most useful habits is <a href="https://example.org/habits" rel="nofollow">reading the source</a> before you share it.' +
      '<p>&gt; quiet pages make you read more' +
      '<p><pre><code>const column = 68\nconst motion = false</code></pre>' +
      `<p>${words(2)}`
    )
  }
  return `C${n}. ${extra} ${words(1 + (n % 3))}<p>Second paragraph of C${n}. ${words(1)}`
}

function hnRow(n: number, depth: number, user: string, extra: string): string {
  const id = 1000 + n
  return `<tr class="athing comtr" id="${id}"><td><table border="0"><tr>
<td class="ind" indent="${depth}"><img src="s.gif" height="1" width="${depth * 40}"></td>
<td valign="top" class="votelinks"><center><a id="up_${id}" href="#"><div class="votearrow" title="upvote"></div></a></center></td>
<td class="default"><div style="margin-top:2px; margin-bottom:-10px;"><span class="comhead">
<a href="user?id=${user}" class="hnuser">${user}</a> <span class="age" title="2026-12-15T1${n % 10}:00:00 1765796400"><a href="item?id=${id}">${n} hours ago</a></span>
<span class="navs"> | <a href="#" class="clicky">next</a> <a class="togg clicky" href="javascript:void(0)">[–]</a></span></span></div><br>
<div class="comment"><div class="commtext c00">${hnText(n, extra)}</div>
<div class="reply"><p><font size="1"><u><a href="reply?id=${id}">reply</a></u></font></p></div></div></td></tr></table></td></tr>`
}

export const HN_PAGE = `<!doctype html><html lang="en"><head><title>${HN_TITLE} | Hacker News</title>
<style>body{font-family:Verdana,Geneva,sans-serif;font-size:10pt;color:#828282;margin:0;padding-bottom:2000px}
#hnmain{background:#f6f6ef;width:85%}.commtext{color:#000;font-size:9pt}.titleline>a{color:#000;font-size:10pt}
.comment{max-width:1215px}.comhead{font-size:8pt}td.ind img{display:block}</style></head>
<body><center><table id="hnmain" border="0" cellpadding="0" cellspacing="0"><tr><td bgcolor="#ff6600">
<span class="pagetop"><b class="hnname"><a href="news">Hacker News</a></b> new | past | comments | ask | show | jobs | submit</span>
</td></tr><tr id="bigbox"><td>
<table class="fatitem" border="0">
<tr class="athing submission" id="100"><td class="title"><span class="titleline"><a href="https://example.com/calm">${HN_TITLE}</a>
<span class="sitebit comhead"> (<a href="from?site=example.com"><span class="sitestr">example.com</span></a>)</span></span></td></tr>
<tr><td class="subtext"><span class="subline"><span class="score" id="score_100">642 points</span> by
<a href="user?id=poster" class="hnuser">poster</a> <span class="age" title="2026-12-15T10:00:00 1765792800"><a href="item?id=100">5 hours ago</a></span> |
<a href="item?id=100">${HN_TREE.length}&nbsp;comments</a></span></td></tr></table><br><br>
<table border="0" class="comment-tree">
${HN_TREE.map(([depth, user, extra], index) => hnRow(index + 1, depth, user, extra)).join('\n')}
</table><br><a href="item?id=100&amp;p=2" class="morelink" rel="next">More</a>
</td></tr></table></center></body></html>`

export const REDDIT_TITLE = 'How do you read long threads?'

const shreddit = (n: number, depth: number, author: string, inner = ''): string =>
  `<shreddit-comment author="${author}" depth="${depth}" score="${40 - n}" thingid="t1_${n}">
<div slot="commentMeta"><a href="/user/${author}">${author}</a> · <faceplate-timeago><time>${n}h ago</time></faceplate-timeago></div>
<div slot="comment"><div class="md"><p>C${n}. ${words(1 + (n % 2))}</p><p>Second paragraph of C${n}.</p></div></div>
${inner}</shreddit-comment>`

export const REDDIT_PAGE = `<!doctype html><html lang="en"><head><title>${REDDIT_TITLE} : r/reading</title>
<style>body{font:14px sans-serif;margin:0;padding-bottom:2000px}shreddit-comment{display:block;margin-left:16px;padding:8px 0}
shreddit-post{display:block;padding:16px}</style></head><body>
<shreddit-post author="op_reader" post-title="${REDDIT_TITLE}" score="321" comment-count="9"
 content-href="https://www.reddit.com/r/reading/comments/abc/how/" created-timestamp="2026-12-15T09:00:00Z">
<h1 slot="title">${REDDIT_TITLE}</h1>
<div slot="text-body"><div class="md"><p>I lose my place in long threads.</p><p>What helps you?</p></div></div>
</shreddit-post>
<shreddit-comment-tree>
${shreddit(1, 0, 'ann', shreddit(2, 1, 'op_reader', shreddit(3, 2, 'ben', shreddit(4, 3, 'cy'))))}
${shreddit(5, 0, 'dee', shreddit(6, 1, 'eli'))}
${shreddit(7, 0, 'flo')}
${shreddit(8, 0, 'gil', shreddit(9, 1, 'op_reader'))}
</shreddit-comment-tree></body></html>`

export function serveThreadPages(): Promise<{ server: Server; base: string }> {
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html; charset=utf-8')
    response.end(request.url?.startsWith('/reddit') ? REDDIT_PAGE : HN_PAGE)
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, base: `http://127.0.0.1:${port}` })
    })
  })
}
