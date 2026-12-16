import { createServer, type Server } from 'node:http'

// Forca fork only (fleet/plans/reading-mode.md, step 3): local pages for the product, paper and
// news shapes. Each is long enough to scroll, and carries the clutter its shape should hide or fold.

export const PRODUCT_TITLE = 'Aurora X2 Wireless Headphones'
export const PAPER_TITLE = 'Calm Interfaces Improve Long-Form Reading: A Controlled Study'
export const NEWS_TITLE = 'City Closes Old Harbor Bridge After Engineers Find Cracks'
export const BROKEN_TITLE = 'Aurora X1 Wireless Headphones'
export const HOWTO_TITLE = 'How to Bake a Simple Harbor Loaf'

const filler = (tag: string, n: number, topic: string): string =>
  `<p>${tag}${n}. ${topic} This paragraph is part of the page so it has real length to scroll ` +
  'through, and it keeps to one calm idea per sentence so a reader can follow it without effort. ' +
  `It repeats its point in other words, which pages often do, as part ${n}.</p>`

const many = (tag: string, from: number, count: number, topic: string): string =>
  Array.from({ length: count }, (_, index) => filler(tag, from + index, topic)).join('\n')

const doc = (title: string, body: string): string => `<!doctype html><html lang="en"><head>
<title>${title}</title><meta charset="utf-8">
<style>body{font:16px/1.5 sans-serif;margin:0 auto;max-width:900px;padding:24px 24px 1600px}
table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:4px}
.badge{display:inline-block;background:#e33;color:#fff;padding:2px 6px}
.promo{background:#ffd;border:2px dashed #fa0;padding:12px}</style></head>
<body><header><nav>Shop · Headphones · Speakers · Deals · Account · Cart (0)</nav></header>
<main><article><h1>${title}</h1>
${body}
</article></main><footer>© Example Store. Terms. Privacy. Cookies.</footer></body></html>`

const MODELS = ['Aurora X1', 'Aurora X2', 'Aurora X2 Pro', 'Aurora Max', 'Aurora Sport']
const COMPARE_ROWS: string[][] = [
  ['Price', '$149', '$249', '$329', '$449', '$199'],
  ['Battery life', '24 hours', '40 hours', '45 hours', '60 hours', '30 hours'],
  ['Weight', '230 g', '250 g', '262 g', '384 g', '210 g'],
  ['Noise cancelling', 'No', 'Adaptive', 'Adaptive with wind filter', 'Adaptive', 'Basic'],
  ['Bluetooth', '5.2', '5.3', '5.3 multipoint', '5.3 multipoint', '5.2'],
  ['Charging', 'Micro-USB', 'USB-C, 10 min gives 5 hours', 'USB-C and wireless', 'USB-C', 'USB-C'],
  ['Water resistance', 'None', 'IPX4', 'IPX4', 'None', 'IPX5'],
  ['Colors', 'Black', 'Black, Sand, Blue', 'Black, Graphite', 'Silver, Black', 'Red, Black']
]

function compareTable(caption: string): string {
  const head = `<thead><tr><th>Model</th>${MODELS.map((m) => `<th>${m}</th>`).join('')}</tr></thead>`
  const rows = COMPARE_ROWS.map(
    ([name, ...cells]) => `<tr><td>${name}</td>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`
  ).join('')
  return `<table><caption>${caption}</caption>${head}<tbody>${rows}</tbody></table>`
}

const SPECS_TABLE = `<table><caption>Technical specifications</caption><tbody>
<tr><th>Driver</th><td>40 mm dynamic</td></tr><tr><th>Frequency</th><td>20 Hz to 20 kHz</td></tr>
<tr><th>Impedance</th><td>32 ohm</td></tr><tr><th>Microphones</th><td>6 beamforming</td></tr>
<tr><th>Codec</th><td>SBC, AAC, LDAC</td></tr><tr><th>In the box</th><td>Case, USB-C cable, 3.5 mm cable</td></tr>
</tbody></table>`

function productBody(title: string): string {
  return `<p class="badge">Bestseller</p>
<p>The ${title} are light, quiet wireless headphones made for long days of work and travel. They fold flat, last a long time on one charge, and keep outside noise away without pressure on your ears.</p>
<p>Price: $249*</p>
<p>Or $21/mo for 12 months†</p>
<ul><li>Up to 40 hours of battery</li><li>Adaptive noise cancelling</li><li>250 g, folds flat</li><li>USB-C fast charging</li></ul>
<p class="badge">Bestseller</p>
<h2>Why you will love them</h2>
${many('M', 1, 6, 'Sound that feels like a quiet room. The Aurora sound is warm and clear at every volume.')}
<h3>Pros</h3><ul><li>Very long battery life</li><li>Comfortable for hours</li><li>Strong noise cancelling for the price</li></ul>
<h3>Cons</h3><ul><li>No wireless charging</li><li>Case is bulky</li></ul>
<h2>Specifications</h2>
${SPECS_TABLE}
<h2>Compare models</h2>
${compareTable('Compare Aurora models')}
${many('M', 7, 8, 'Made to last, with parts you can replace. Ear pads and the band are easy to swap at home.')}
<p class="promo">Customers also bought: Aurora travel case, Aurora USB-C cable, Aurora ear pads.</p>
<h2>Reviews</h2>
<p>★★★★☆ 4.6 out of 5 from 2,140 reviews. Write a review and see all reviews.</p>
<p class="promo">Sign up to our newsletter and get 10% off your first order.</p>
<p>* Price includes VAT. Free shipping on orders over $50; otherwise shipping is $6.</p>
<p>† 0% APR financing for 12 months, subject to credit approval. Total cost $252.</p>`
}

const figure = (n: number, caption: string): string =>
  `<figure><img src="/fig/${n}.svg" alt="" width="480" height="240"><figcaption>Figure ${n}: ${caption}</figcaption></figure>`

const PAPER_BODY = `<p>Ana Ionescu, Ben Walker and Chen Li · Institute for Reading Research</p>
<h2>Abstract</h2>
<p>Long-form reading on screens is often interrupted by moving page elements. We ran a controlled study with 240 adults who read the same essays in a calm interface or in a busy one. Readers in the calm condition finished more pages, remembered more, and reported less fatigue. We release the materials and the reading speed data.</p>
<h2>1 Introduction</h2>
${many('R', 1, 4, 'Screens are full of motion. Banners, pop-ups and ads compete with the text for the reader.')}
<p>We measure reading speed as words read per minute while the reader keeps at least 70% recall on a short quiz afterwards.</p>
<h2>2 Method</h2>
${many('R', 5, 3, 'Each participant read four essays of about 3,000 words in one of two interfaces.')}
${figure(1, 'The calm and the busy interface side by side, with the same essay.')}
${many('R', 8, 3, 'The busy interface added a sticky banner, two ads and a newsletter pop-up after one minute.')}
<h2>3 Results</h2>
<p>Readers in the calm condition finished 31% more pages than readers in the busy condition (p &lt; 0.01), with the same recall on the quiz.</p>
${figure(2, 'Pages finished per participant in each condition, with 95% intervals.')}
${many('R', 11, 4, 'Fatigue ratings were lower in the calm condition at every point we asked.')}
${figure(3, 'Self-reported fatigue over 40 minutes of reading.')}
<h2>4 Discussion</h2>
${many('R', 15, 5, 'Calm interfaces cost little to build and help readers most on long texts.')}
<h2>References</h2>
<ol>${Array.from({ length: 12 }, (_, i) => `<li>[${i + 1}] A. Author and B. Writer. A study of reading on screens, part ${i + 1}. Journal of Reading, 2020.</li>`).join('')}</ol>
<h2>Appendix A: Materials</h2>
${many('A', 1, 3, 'The four essays came from a public collection and were edited only for length.')}`

const NEWS_BODY = `<p>By Dana Reporter · March 4, 2026</p>
<p>The city closed the Old Harbor Bridge on Monday after engineers found cracks in two of its steel supports, sending about 30,000 daily drivers onto other routes.</p>
<p class="promo">Share this story: Facebook · X · Email · Copy link</p>
<p class="promo">LIVE: Follow our live updates on the bridge closure as they happen.</p>
<p>On Saturday, March 1, a jogger reported a long crack on the north side of the bridge to the city's help line.</p>
${many('N', 1, 3, 'The bridge opened in 1962 and carries four lanes of traffic over the harbor mouth.')}
<p>On Sunday, March 2, city engineers inspected the bridge and found a second crack in a support under the south lanes.</p>
<blockquote><p>"We will not take any risks with people's lives," Mayor Lena Ortiz said on Monday.</p></blockquote>
<p>On Monday, March 3, at 6 a.m., police closed the bridge to all traffic and set up detours through the East Tunnel.</p>
<p class="promo">Related: Five bridges in the region that need repair soon.</p>
${many('N', 4, 4, 'Drivers faced long delays on the detour routes during the morning rush.')}
<p>The bridge will stay closed until at least April 15, officials said, while engineers decide whether to repair or replace the supports.</p>
<p class="promo">Read more: How the city pays for road repairs.</p>
${many('N', 8, 10, 'City council members asked for a full review of all older bridges.')}
<p class="promo">Advertisement</p>`

const HOWTO_BODY = `
<p>This loaf needs no machine and no special flour. It bakes in a plain pot, keeps for three days, and the dough asks for only a few minutes of real work spread over one calm afternoon.</p>
<p>Pin this recipe for later and share it with a friend who bakes.</p>
<h2>What you need</h2>
<ul><li>500 g bread flour</li><li>350 ml warm water</li><li>7 g dry yeast</li><li>10 g salt</li><li>A heavy pot with a lid</li></ul>
${many('H', 1, 4, 'Good bread starts with patience more than with skill or tools.')}
<h2>Steps</h2>
<p>Step 1: Stir the yeast into the warm water and wait five minutes until it foams a little on top.</p>
<p>Step 2: Mix the flour and salt, pour in the water, and stir until no dry flour is left in the bowl.</p>
<p>Step 3: Cover the bowl and let the dough rise for two hours, until it has doubled and is full of bubbles.</p>
<p>Step 4: Heat the pot in the oven at 230 degrees, drop the dough in, and bake for 40 minutes with the lid on.</p>
${many('H', 5, 4, 'Let the loaf cool for an hour before you cut it, or the inside turns gummy.')}`

export const PAGES: Record<string, { title: string; html: string }> = {
  '/product': { title: PRODUCT_TITLE, html: doc(PRODUCT_TITLE, productBody(PRODUCT_TITLE)) },
  '/broken-product': { title: BROKEN_TITLE, html: doc(BROKEN_TITLE, productBody(BROKEN_TITLE)) },
  '/paper': { title: PAPER_TITLE, html: doc(PAPER_TITLE, PAPER_BODY) },
  '/news': { title: NEWS_TITLE, html: doc(NEWS_TITLE, NEWS_BODY) },
  '/howto': { title: HOWTO_TITLE, html: doc(HOWTO_TITLE, HOWTO_BODY) }
}

const FIGURE_COLORS = ['#3b6ea5', '#5a8f4e', '#a5673b']

function figureSvg(n: number): string {
  const color = FIGURE_COLORS[(n - 1) % FIGURE_COLORS.length]
  const bars = [60, 120, 90, 170, 140]
    .map(
      (h, i) => `<rect x="${60 + i * 80}" y="${210 - h}" width="50" height="${h}" fill="${color}"/>`
    )
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="240" viewBox="0 0 480 240"><rect width="480" height="240" fill="#f4f4f2"/>${bars}<text x="20" y="30" font-family="sans-serif" font-size="16">Figure ${n}</text></svg>`
}

export function serveShapePages(): Promise<{ server: Server; base: string }> {
  const server = createServer((request, response) => {
    const url = request.url ?? '/'
    const fig = /^\/fig\/(\d+)\.svg$/.exec(url)
    if (fig) {
      response.setHeader('content-type', 'image/svg+xml')
      response.end(figureSvg(Number(fig[1])))
      return
    }
    response.setHeader('content-type', 'text/html; charset=utf-8')
    response.end((PAGES[url] ?? PAGES['/product']).html)
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, base: `http://127.0.0.1:${port}` })
    })
  })
}
