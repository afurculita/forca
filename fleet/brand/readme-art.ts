// Prints one HTML page of README art: `bun fleet/brand/readme-art.ts banner-light|banner-dark|styles|palettes`.
// make-readme-art.sh screenshots the page with headless Chrome. The page expects outfit.woff2 next to it.
import {
  FORCA_ICON_MATERIALS,
  FORCA_ICON_PALETTES,
  type ForcaIconDesign,
  type ForcaIconMark,
  type ForcaIconMaterial
} from '../../src/shared/fleet/forca-icon'
import { buildForcaIconSvg } from '../../src/shared/fleet/forca-icon-svg'

const kind = process.argv[2] ?? 'banner-light'

const ART_SIZES: Record<string, [number, number]> = {
  'banner-light': [880, 240],
  'banner-dark': [880, 240],
  social: [1280, 640],
  styles: [880, 400],
  palettes: [880, 140]
}

let idCount = 0
function palette(id: string): ForcaIconDesign['colors'] {
  const found = FORCA_ICON_PALETTES.find((option) => option.id === id) ?? FORCA_ICON_PALETTES[0]
  return { ...found.colors }
}

/** The mac frame pads the 824px tile inside 1024px, so the visible tile is `tile` wide. */
function icon(design: ForcaIconDesign, x: number, y: number, tile: number): string {
  const full = (tile * 1024) / 824
  const pad = (tile * 100) / 824
  const svg = buildForcaIconSvg(design, 'mac', `r${++idCount}`)
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
  return `<img src="${src}" style="position:absolute;left:${x - pad}px;top:${y - pad}px;width:${full}px;height:${full}px">`
}

function design(
  mark: ForcaIconMark,
  material: ForcaIconMaterial,
  paletteId: string
): ForcaIconDesign {
  return { mark, material, palette: paletteId, colors: palette(paletteId) }
}

const LABEL = 'font:500 13px -apple-system,system-ui,sans-serif;color:#8B949E;text-align:center'

// Each style shown in a different palette, so the sheet also shows the color range.
const STYLE_SHEET: [ForcaIconMaterial, string, ForcaIconMark][] = [
  ['glass', 'sunset', 'finOrb'],
  ['clear', 'ocean', 'finOrb'],
  ['flat', 'grape', 'hookF'],
  ['dark', 'berry', 'finOrb'],
  ['clay', 'lime', 'finOrb'],
  ['metal', 'arctic', 'hookF'],
  ['wood', 'coral', 'finOrb'],
  ['paint', 'lava', 'finOrb'],
  ['neon', 'orca', 'finOrb'],
  ['paper', 'mint', 'finOrb']
]

function grid(): string {
  const tile = 112
  const gapX = (880 - 5 * tile) / 6
  return STYLE_SHEET.map(([material, paletteId, mark], index) => {
    const x = gapX + (index % 5) * (tile + gapX)
    const y = 28 + Math.floor(index / 5) * 190
    const label = FORCA_ICON_MATERIALS.find((option) => option.id === material)?.label ?? material
    return `${icon(design(mark, material, paletteId), x, y, tile)}<div style="position:absolute;left:${x - 20}px;top:${y + tile + 22}px;width:${tile + 40}px;${LABEL}">${label}</div>`
  }).join('')
}

function palettes(): string {
  const tile = 64
  const gap = (880 - 10 * tile) / 11
  return FORCA_ICON_PALETTES.map((option, index) => {
    const x = gap + index * (tile + gap)
    return `${icon(design('finOrb', 'glass', option.id), x, 18, tile)}<div style="position:absolute;left:${x - 12}px;top:${18 + tile + 18}px;width:${tile + 24}px;${LABEL}">${option.label}</div>`
  }).join('')
}

// The wordmark: the Hook f drawn as a path, then "orca" in Outfit 800. Same geometry as the
// approved lab page (wordmark mode "Ink + orb-color bar", hook angle 0.5).
const WORDMARK_SCRIPT = `
const f2=n=>+n.toFixed(2),rad=a=>a*Math.PI/180;
const pill=(x,y,w,h)=>{const r=Math.min(w,h)/2;return \`M\${f2(x+r)} \${f2(y)}H\${f2(x+w-r)}A\${f2(r)} \${f2(r)} 0 0 1 \${f2(x+w-r)} \${f2(y+h)}H\${f2(x+r)}A\${f2(r)} \${f2(r)} 0 0 1 \${f2(x+r)} \${f2(y)}Z\`};
let FM;
function metrics(){const c=document.createElement('canvas').getContext('2d');c.font='800 1000px Outfit';const m=t=>c.measureText(t),x=m('x'),l=m('l'),o=m('o');
 FM={xh:x.actualBoundingBoxAscent/1000,asc:l.actualBoundingBoxAscent/1000,stem:(l.actualBoundingBoxRight+l.actualBoundingBoxLeft)/1000,olsb:-o.actualBoundingBoxLeft/1000,orcaW:m('orca').width/1000}}
function labF(h,k,ox,oy){const X=v=>f2(ox+v*k),Y=v=>f2(oy+v*k),r=v=>f2(v*k),e=rad(250+h*60),O=[128+50*Math.cos(e),78+50*Math.sin(e)],I=[128+22*Math.cos(e),78+22*Math.sin(e)];
 return{f:\`M\${X(78)} \${Y(168)}V\${Y(78)}A\${r(50)} \${r(50)} 0 0 1 \${X(O[0])} \${Y(O[1])}A\${r(14)} \${r(14)} 0 0 1 \${X(I[0])} \${Y(I[1])}A\${r(22)} \${r(22)} 0 0 0 \${X(106)} \${Y(78)}V\${Y(168)}A\${r(14)} \${r(14)} 0 0 1 \${X(78)} \${Y(168)}Z\`,bar:pill(ox+52*k,oy+102*k,86*k,26*k),right:ox+Math.max(138,O[0]+12)*k}}
function wm(L,by,S,h){const k=FM.stem*S/28,ox=L-52*k,oy=by+.012*S-182*k,F=labF(h,k,ox,oy),ls=-.02*S,tx=F.right+.03*S-FM.olsb*S;
 return{f:F.f,bar:F.bar,tx,by,S,ls,width:tx-L+FM.orcaW*S+3*ls}}
`

function banner(dark: boolean, W = 880, H = 240, S = 150, lift = 0): string {
  const ink = dark ? '#FFFFFF' : '#0E0E14'
  // The bar takes the orb color; on a light page Sunset's yellow is too pale, so it takes the tile pink.
  const bar = dark ? FORCA_ICON_PALETTES[0].colors.acc : FORCA_ICON_PALETTES[0].colors.a
  const sizes = JSON.stringify({ W, H, S, lift, ink, bar })
  // Icon and wordmark are laid out together once the font's sizes are known.
  return `<div id="lockup"></div><script>${WORDMARK_SCRIPT}
document.fonts.load('800 100px Outfit').then(()=>{metrics();const P=${sizes},S=P.S,h=.5;
 const tile=FM.asc*S*1.42,gap=tile*.3,G0=wm(0,0,S,h),total=tile+gap+G0.width,L=(P.W-total)/2,by=P.H/2+FM.asc*S/2-P.lift;
 const G=wm(L+tile+gap,by,S,h),iy=by-FM.asc*S/2-tile/2-FM.asc*S*.02;
 const img=document.getElementById('icon');img.style.left=(L-tile*100/824)+'px';img.style.top=(iy-tile*100/824)+'px';img.style.width=img.style.height=(tile*1024/824)+'px';
 document.getElementById('lockup').innerHTML=\`<svg width="\${P.W}" height="\${P.H}" style="position:absolute;left:0;top:0"><path d="\${G.f}" fill="\${P.ink}"/><text x="\${f2(G.tx)}" y="\${f2(G.by)}" font-family="Outfit" font-weight="800" font-size="\${S}" letter-spacing="\${f2(G.ls)}" fill="\${P.ink}">orca</text><path d="\${G.bar}" fill="\${P.bar}"/></svg>\`;
});</script>${icon(design('finOrb', 'glass', 'sunset'), 0, 0, 100).replace('<img ', '<img id="icon" ')}`
}

// GitHub's social preview (1280x640): the dark banner on a Sunset-lit background, with a tagline.
function social(): string {
  const glow =
    'radial-gradient(60% 70% at 22% 30%,rgba(255,46,136,.35),transparent 70%),radial-gradient(55% 65% at 85% 85%,rgba(255,178,63,.28),transparent 70%),#0E0E14'
  const tagline =
    'position:absolute;left:0;top:450px;width:1280px;text-align:center;font:500 34px -apple-system,system-ui,sans-serif;color:#C9C9D6'
  return `<div style="position:absolute;inset:0;background:${glow}"></div>${banner(true, 1280, 640, 190, 60)}<div style="${tagline}">A personal build of Orca, synced every day</div>`
}

function body(): string {
  if (kind === 'social') {
    return social()
  }
  if (kind === 'styles') {
    return grid()
  }
  if (kind === 'palettes') {
    return palettes()
  }
  return banner(kind === 'banner-dark')
}

const [width, height] = ART_SIZES[kind] ?? ART_SIZES['banner-light']
process.stdout.write(`<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Outfit;font-weight:800;src:url(outfit.woff2) format('woff2')}
html,body{margin:0;background:transparent}body{position:relative;width:${width}px;height:${height}px;overflow:hidden}
</style></head><body>${body()}</body></html>`)
