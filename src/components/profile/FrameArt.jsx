import { useId } from 'react'

// The decorated ring drawn around an avatar (lib/frames.js). The avatar is
// the circle (0,0)–(100,100); the ring sits just outside it and the
// ornaments reach further out, so the drawing overflows the avatar box
// without moving the layout. Each frame has a theme:
//   Bronce   «Jardín»    peach ring with flower bunches, leaves, a ladybird
//   Plata    «Cielo»     silver-blue ring with fluffy clouds, a moon, stars
//   Oro      «Realeza»   gold ring with a big bow, set gems and laurels
//   Olímpico «Lavanda»   turning purple ring with cat ears, clouds, hearts
//   Campeón  wings, laurels, a jewelled crown, a «CAMPEÓN» banner, the medal
// Outlines use a dark shade of each frame's colour, not black. Small avatars
// (comments) get the ring only. Olímpico turns and champion frames shine;
// both stop for reduced motion (.tp-spin / .tp-shine in index.css).

const METALS = {
  bronce: { light: '#ffe1c7', mid: '#f4a06b', dark: '#d0703a', line: '#8a3d12' },
  plata: { light: '#ffffff', mid: '#c4dcf3', dark: '#86a9cf', line: '#35567a' },
  oro: { light: '#fff3b0', mid: '#f8bf2c', dark: '#c47f0e', line: '#6e3f00' },
  'campeon-oro': { light: '#fff3b0', mid: '#f8bf2c', dark: '#c47f0e', line: '#6e3f00' },
  'campeon-plata': { light: '#ffffff', mid: '#c9d1dd', dark: '#8a95a8', line: '#3f4a5c' },
  'campeon-bronce': { light: '#ffd2a8', mid: '#d98447', dark: '#9a4f22', line: '#5e2c0f' },
  olimpico: { line: '#3a2f7a' },
}
// Olímpico's ring: shades of purple that turn slowly.
const PURPLES = ['#efe6ff', '#cdb4ff', '#a67cf5', '#7c4ddb', '#a67cf5', '#cdb4ff']
const CHAMPION_RANK = { 'campeon-oro': 1, 'campeon-plata': 2, 'campeon-bronce': 3 }
const rad = (deg) => (deg * Math.PI) / 180
const at = (r, deg) => [50 + r * Math.cos(rad(deg)), 50 + r * Math.sin(rad(deg))]

// --- small pieces ---------------------------------------------------------------

function Sparkle({ x, y, r = 7, fill = '#fffbe0', line }) {
  const d = `M${x} ${y - r}Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y}Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r}Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y}Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r}Z`
  return <path d={d} fill={fill} stroke={line} strokeWidth="1.3" strokeLinejoin="round" />
}

function Star({ x, y, r = 8, fill = '#ffe066', line }) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const rr = i % 2 ? r * 0.5 : r
    return `${(x + rr * Math.cos(a)).toFixed(1)},${(y + rr * Math.sin(a)).toFixed(1)}`
  }).join(' ')
  return <polygon points={pts} fill={fill} stroke={line} strokeWidth="1.5" strokeLinejoin="round" />
}

function Heart({ x, y, s = 1, fill = '#ff8fb3', line }) {
  return <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 3C-2-3-10-2-9 4c1 4 6 7 9 10 3-3 8-6 9-10 1-6-7-7-9-1Z" fill={fill} stroke={line} strokeWidth={1.4 / s} strokeLinejoin="round" />
}

function Flower({ x, y, r = 8, petal = '#ffa8cc', center = '#ffe066', line, petals = 5, turn = 0 }) {
  return (
    <g>
      {Array.from({ length: petals }, (_, i) => {
        const a = turn + (360 / petals) * i
        const [px, py] = [x + r * 0.62 * Math.cos(rad(a)), y + r * 0.62 * Math.sin(rad(a))]
        return <ellipse key={i} cx={px} cy={py} rx={r * 0.55} ry={r * 0.42} transform={`rotate(${a} ${px} ${py})`} fill={petal} stroke={line} strokeWidth="1.2" />
      })}
      <circle cx={x} cy={y} r={r * 0.36} fill={center} stroke={line} strokeWidth="1.2" />
      <circle cx={x - r * 0.12} cy={y - r * 0.12} r={r * 0.1} fill="#fff" />
    </g>
  )
}

function Leaf({ x, y, angle, len = 14, fill = '#8fd99a', line }) {
  return (
    <g transform={`rotate(${angle} ${x} ${y})`}>
      <path d={`M${x} ${y}q${len * 0.5} ${-len * 0.38} ${len} 0q${-len * 0.5} ${len * 0.38} ${-len} 0z`} fill={fill} stroke={line} strokeWidth="1.2" strokeLinejoin="round" />
      <path d={`M${x + 1} ${y}H${x + len - 2}`} stroke={line} strokeOpacity=".5" strokeWidth=".9" />
    </g>
  )
}

function Cloud({ x, y, s = 1, line, fill = '#ffffff' }) {
  const parts = [[0, 0, 9], [10, -5, 11], [22, 0, 9], [11, 4, 9]]
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {parts.map(([cx, cy, r], i) => <circle key={`o${i}`} cx={cx} cy={cy} r={r + 1.4 / s} fill={line} />)}
      {parts.map(([cx, cy, r], i) => <circle key={`f${i}`} cx={cx} cy={cy} r={r} fill={fill} />)}
      <path d="M3-3a6 6 0 0 1 6-5" stroke="#dbe9f7" strokeWidth={2 / s} strokeLinecap="round" fill="none" />
    </g>
  )
}

function Gem({ x, y, r = 5, fill, line }) {
  return (
    <g>
      <path d={`M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`} fill={fill} stroke={line} strokeWidth="1.3" strokeLinejoin="round" />
      <path d={`M${x - r * 0.4} ${y - r * 0.2}l${r * 0.35} -${r * 0.4}`} stroke="#fff" strokeWidth="1.2" strokeLinecap="round" />
    </g>
  )
}

function Bow({ x, y, s = 1, fill = '#ff8fb3', shade = '#ff5f95', line }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-3 4-12 22-4 19 0 26 3 6Z" fill={shade} stroke={line} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M3 4 12 22 4 19 0 26-3 6Z" fill={shade} stroke={line} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M0 0C-8-12-22-10-21 0-20 10-8 10 0 2Z" fill={fill} stroke={line} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M0 0C8-12 22-10 21 0 20 10 8 10 0 2Z" fill={fill} stroke={line} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M-16-3c2-3 6-4 9-2M16-3c-2-3-6-4-9-2" stroke="#fff" strokeOpacity=".7" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      <rect x="-5" y="-5" width="10" height="10" rx="4" fill={shade} stroke={line} strokeWidth="1.6" />
    </g>
  )
}

function Laurel({ a0, a1, count, fill, vein, line, r = 64 }) {
  return Array.from({ length: count }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / (count - 1)
    const [x, y] = at(r, a)
    const tilt = a + (a1 > a0 ? 55 : -55)
    return (
      <g key={a} transform={`rotate(${tilt} ${x} ${y})`}>
        <ellipse cx={x} cy={y} rx="9" ry="4" fill={fill} stroke={line} strokeWidth="1.3" />
        <line x1={x - 7} y1={y} x2={x + 7} y2={y} stroke={vein} strokeWidth="1" />
      </g>
    )
  })
}

function Ring({ m, grad, width = 10 }) {
  const hl = 51 + width * 0.72
  return (
    <>
      <circle cx="50" cy="50" r={51 + width / 2} fill="none" stroke={grad} strokeWidth={width} />
      <path d={`M${at(hl, 195).join(' ')}A${hl} ${hl} 0 0 1 ${at(hl, 300).join(' ')}`} fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="50" cy="50" r={51 + width} fill="none" stroke={m.line} strokeWidth="2.2" />
      <circle cx="50" cy="50" r="51" fill="none" stroke={m.line} strokeWidth="2" />
    </>
  )
}

function Ribbon({ y, width, fill, line, text }) {
  const x0 = 50 - width / 2
  const x1 = 50 + width / 2
  return (
    <g>
      <path d={`M${x0 - 10} ${y + 4}h12v12h-12l5-6z`} fill="#c2410c" stroke={line} strokeWidth="1.6" strokeLinejoin="round" />
      <path d={`M${x1 + 10} ${y + 4}h-12v12h12l-5-6z`} fill="#c2410c" stroke={line} strokeWidth="1.6" strokeLinejoin="round" />
      <path d={`M${x0} ${y}Q50 ${y - 6} ${x1} ${y}v14Q50 ${y + 8} ${x0} ${y + 14}z`} fill={fill} stroke={line} strokeWidth="1.8" strokeLinejoin="round" />
      {text && <text x="50" y={y + 10} textAnchor="middle" fontFamily="var(--font-display)" fontWeight="800" fontSize="9" letterSpacing="1" fill="#fff" stroke={line} strokeWidth="1.6" paintOrder="stroke">{text}</text>}
    </g>
  )
}

function Crown({ y = -26, scale = 1, fill, line }) {
  return (
    <g transform={`translate(50 ${y}) scale(${scale}) translate(-50 0)`}>
      <path d="M28 24 24 2 38 13 50 -6 62 13 76 2 72 24Z" fill={fill} stroke={line} strokeWidth="2" strokeLinejoin="round" />
      <rect x="27" y="22" width="46" height="7" rx="3.5" fill={fill} stroke={line} strokeWidth="1.8" />
      <circle cx="50" cy="13" r="4" fill="#ff7f79" stroke={line} strokeWidth="1.2" />
      <circle cx="37" cy="17" r="2.6" fill="#86d7ff" stroke={line} strokeWidth="1" />
      <circle cx="63" cy="17" r="2.6" fill="#8ee8bf" stroke={line} strokeWidth="1" />
      <circle cx="50" cy="-6" r="2.4" fill="#fff" stroke={line} strokeWidth="1" />
    </g>
  )
}

function Wing({ side, fill, shade, line }) {
  const feathers = [[-8, 46, 12], [0, 40, 11], [8, 33, 10], [16, 26, 9], [24, 19, 8]]
  return (
    <g transform={side === 'left' ? 'translate(100 0) scale(-1 1)' : undefined}>
      {feathers.map(([dy, len, w], i) => (
        <path key={i} d={`M104 ${40 + dy}q${len * 0.6} ${-12 + i * 2} ${len} ${-4 + i * 5}q${-len * 0.45} ${w} ${-len} ${w}z`} fill={i % 2 ? shade : fill} stroke={line} strokeWidth="1.5" strokeLinejoin="round" />
      ))}
      <circle cx="104" cy="46" r="4" fill={fill} stroke={line} strokeWidth="1.4" />
    </g>
  )
}

// --- themes ---------------------------------------------------------------------

function Jardin({ m }) {
  const leaf = { fill: '#8fd99a', line: '#2f7a45' }
  return (
    <>
      {/* Bunch on the upper left. */}
      <Leaf x={-2} y={22} angle={-150} len={16} {...leaf} />
      <Leaf x={8} y={4} angle={-80} len={14} {...leaf} />
      <Leaf x={-4} y={34} angle={160} len={13} {...leaf} />
      <Flower x={2} y={14} r={11} petal="#ffa8cc" line={m.line} />
      <Flower x={20} y={-4} r={8} petal="#ffe066" center="#ff9f43" line={m.line} turn={20} />
      <Flower x={-10} y={36} r={6} petal="#ffffff" center="#ffe066" line={m.line} turn={10} />
      {/* Bunch on the lower right. */}
      <Leaf x={92} y={100} angle={20} len={16} {...leaf} />
      <Leaf x={104} y={80} angle={-30} len={14} {...leaf} />
      <Flower x={98} y={92} r={12} petal="#ffbe7a" center="#ffe066" line={m.line} turn={15} />
      <Flower x={78} y={108} r={7} petal="#ffa8cc" line={m.line} turn={30} />
      <Flower x={112} y={74} r={6} petal="#c4a8ff" center="#ffe066" line={m.line} />
      {/* A ladybird on the right side of the ring. */}
      <g transform="translate(108 38) rotate(20)">
        <ellipse cx="0" cy="0" rx="6.5" ry="5.5" fill="#ff5f5f" stroke={m.line} strokeWidth="1.3" />
        <circle cx="-6" cy="0" r="3" fill="#3a2a2a" />
        <line x1="0" y1="-5.5" x2="0" y2="5.5" stroke="#3a2a2a" strokeWidth="1" />
        <circle cx="-2.5" cy="-2" r="1.2" fill="#3a2a2a" /><circle cx="2.5" cy="2.2" r="1.2" fill="#3a2a2a" /><circle cx="2.8" cy="-2.4" r="1" fill="#3a2a2a" />
      </g>
      <Sparkle x={74} y={-12} r={5} line={m.line} />
      <Sparkle x={-14} y={78} r={4} line={m.line} />
    </>
  )
}

function Cielo({ m }) {
  return (
    <>
      <Cloud x={-24} y={90} s={1.15} line={m.line} />
      <Cloud x={84} y={104} s={0.9} line={m.line} />
      <Cloud x={92} y={20} s={0.75} line={m.line} />
      {/* Crescent moon on the upper left. */}
      <path d="M8 -18a18 18 0 1 0 14 30 14 14 0 1 1-14-30z" fill="#ffe066" stroke={m.line} strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="6" cy="0" r="1.6" fill="#f5c23a" /><circle cx="12" cy="6" r="1.1" fill="#f5c23a" />
      <Star x={40} y={-14} r={7} line={m.line} />
      <Star x={118} y={56} r={6} fill="#fff6c4" line={m.line} />
      <Star x={-16} y={56} r={5} fill="#fff6c4" line={m.line} />
      <Sparkle x={72} y={-10} r={5} fill="#ffffff" line={m.line} />
      <Sparkle x={118} y={0} r={4} fill="#ffffff" line={m.line} />
    </>
  )
}

function RealezaBack() {
  return (
    <>
      <Laurel a0={110} a1={175} count={5} fill="#9be3a0" vein="#2f7a45" line="#2f7a45" />
      <Laurel a0={70} a1={5} count={5} fill="#9be3a0" vein="#2f7a45" line="#2f7a45" />
    </>
  )
}

function Realeza({ m }) {
  return (
    <>
      {[[200, '#ffa8cc'], [340, '#8fd3ff'], [270, '#90ecc4'], [90, '#c4a8ff']].map(([a, fill]) => { const [x, y] = at(56, a); return <Gem key={a} x={x} y={y} r={5} fill={fill} line={m.line} /> })}
      <Bow x={50} y={-10} s={1.15} line={m.line} />
      <Sparkle x={112} y={10} r={8} line={m.line} />
      <Sparkle x={-12} y={4} r={5} line={m.line} />
      <Sparkle x={-6} y={110} r={4} line={m.line} />
    </>
  )
}

function LavandaBack({ m }) {
  return (
    <>
      {/* Cat ears behind the ring. */}
      {[[18, -14, -1], [82, -14, 1]].map(([x, y, s]) => (
        <g key={x}>
          <path d={`M${x - 16 * s} ${y + 22}L${x + 2 * s} ${y - 6}L${x + 16 * s} ${y + 20}Z`} fill="#b48cff" stroke={m.line} strokeWidth="2" strokeLinejoin="round" />
          <path d={`M${x - 8 * s} ${y + 18}L${x + 2 * s} ${y + 2}L${x + 9 * s} ${y + 17}Z`} fill="#ffa8cc" />
        </g>
      ))}
    </>
  )
}

function Lavanda({ m }) {
  return (
    <>
      <Cloud x={-26} y={98} s={1} line={m.line} />
      <Cloud x={90} y={100} s={1} line={m.line} />
      <Heart x={116} y={36} s={0.8} fill="#c4a8ff" line={m.line} />
      <Heart x={-14} y={40} s={0.6} fill="#ff8fb3" line={m.line} />
      <Star x={50} y={-12} r={7} line={m.line} />
      <Sparkle x={112} y={70} r={5} fill="#ffffff" line={m.line} />
      <Sparkle x={-14} y={74} r={4} fill="#ffffff" line={m.line} />
    </>
  )
}

function ChampionBack({ m }) {
  return (
    <>
      <Wing side="left" fill={m.light} shade={m.mid} line={m.line} />
      <Wing side="right" fill={m.light} shade={m.mid} line={m.line} />
      <Laurel a0={105} a1={160} count={4} fill="#9be3a0" vein="#2f7a45" line="#2f7a45" />
      <Laurel a0={75} a1={20} count={4} fill="#9be3a0" vein="#2f7a45" line="#2f7a45" />
    </>
  )
}

function Champion({ m, rank }) {
  return (
    <>
      <Crown y={-34} fill={m.mid} line={m.line} />
      <Ribbon y={98} width={64} fill="#ff5f6d" line={m.line} text="CAMPEÓN" />
      <circle cx="50" cy="126" r="11" fill={`url(#medal-${rank})`} stroke={m.line} strokeWidth="2" />
      <text x="50" y="131" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="800" fontSize="13" fill={m.line}>{rank}</text>
      <Sparkle x={-6} y={-6} r={6} line={m.line} />
      <Sparkle x={108} y={-10} r={8} line={m.line} />
      <Sparkle x={124} y={104} r={5} line={m.line} />
      <Sparkle x={-22} y={100} r={4} line={m.line} />
    </>
  )
}

export default function FrameArt({ frame, plain = false }) {
  const id = useId().replace(/:/g, '')
  const m = METALS[frame]
  if (!m) return null
  const rank = CHAMPION_RANK[frame]
  const pad = plain ? 14 : rank ? 54 : 40
  const box = `${-pad} ${-pad} ${100 + 2 * pad} ${100 + 2 * pad}`
  const grad = `url(#g${id})`
  const deco = !plain

  return (
    <svg viewBox={box} aria-hidden="true" className="pointer-events-none absolute overflow-visible" style={{ inset: `-${pad}%`, width: `${100 + 2 * pad}%`, height: `${100 + 2 * pad}%` }}>
      <defs>
        {m.mid && (
          <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={m.light} />
            <stop offset=".5" stopColor={m.mid} />
            <stop offset="1" stopColor={m.dark} />
          </linearGradient>
        )}
        {rank && (
          <radialGradient id={`medal-${rank}`} cx=".35" cy=".3" r=".8">
            <stop offset="0" stopColor={m.light} />
            <stop offset="1" stopColor={m.mid} />
          </radialGradient>
        )}
      </defs>

      {/* Behind the ring: wings, wreaths, ears. */}
      {deco && rank && <ChampionBack m={m} />}
      {deco && frame === 'oro' && <RealezaBack />}
      {deco && frame === 'olimpico' && <LavandaBack m={m} />}

      {frame === 'olimpico' ? (
        <>
          <g className="tp-spin">
            {PURPLES.map((color, i) => (
              <circle key={i} cx="50" cy="50" r="56" fill="none" stroke={color} strokeWidth="10" pathLength="60" strokeDasharray="10 50" strokeDashoffset={-i * 10} />
            ))}
          </g>
          <circle cx="50" cy="50" r="61" fill="none" stroke={m.line} strokeWidth="2.2" />
          <circle cx="50" cy="50" r="51" fill="none" stroke={m.line} strokeWidth="2" />
        </>
      ) : <Ring m={m} grad={grad} width={rank ? 12 : 10} />}

      {rank && <circle className="tp-shine" cx="50" cy="50" r="57" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="3" pathLength="100" strokeDasharray="9 91" strokeLinecap="round" />}

      {/* In front of the ring. */}
      {deco && rank && <Champion m={m} rank={rank} />}
      {deco && frame === 'bronce' && <Jardin m={m} />}
      {deco && frame === 'plata' && <Cielo m={m} />}
      {deco && frame === 'oro' && <Realeza m={m} />}
      {deco && frame === 'olimpico' && <Lavanda m={m} />}
    </svg>
  )
}
