import cath from '../../assets/cath.webp'

// Cath, TeacherCath's cat: the second mascot, next to Peri's penguin
// (PeriPenguin). A cartoon tabby sitting with her head tilted and smiling, drawn in the same
// style as Peri and cut out of its white background in src/assets/cath.webp. Decoration only (aria-hidden).
// Same options as PeriPenguin:
//   flip:     mirror her
//   question: a hand-drawn «?» floats behind her head
//   halo:     a colour for a sticker-like rim around her, so her dark outline
//             still shows on a dark background (the footer)

// Size of the drawing's viewBox (the image's proportions, 186 high like Peri).
const W = 118.6
const H = 186.0

// The drawing's outer outline, traced from the image.
const OUTLINE = 'M34.9 184.8 L29.9 184.9 L12.3 177.9 L4.2 170.0 L0.7 159.8 L2.2 153.2 L5.1 145.9 L14.5 139.1 L15.6 127.3 L22.0 113.6 L36.1 94.2 L28.0 88.4 L20.7 76.7 L18.4 61.6 L9.5 48.2 L7.4 36.6 L9.3 32.8 L19.5 30.8 L23.5 30.4 L33.1 32.5 L47.7 23.2 L65.1 18.4 L70.7 10.2 L78.0 2.9 L82.0 0.8 L89.2 6.7 L91.6 11.3 L94.5 18.0 L95.7 28.2 L105.0 41.0 L107.4 52.3 L107.7 55.5 L105.0 67.1 L99.5 75.6 L106.4 89.5 L115.8 119.7 L117.5 127.9 L117.6 130.5 L113.6 145.8 L108.6 156.4 L111.7 161.3 L111.9 166.8 L108.4 170.5 L102.3 171.6 L97.4 170.9 L95.6 176.4 L89.2 179.3 L81.7 179.0 L75.3 174.6 L69.2 178.5 L62.2 179.3 L55.9 177.0 L54.1 172.1 L48.8 172.6 L48.3 178.4 L43.8 183.4 L42.1 184.4 Z'

export default function CathCat({ className = '', flip = false, question = false, halo = null }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox={`0 0 ${W} ${H}`} className={`overflow-visible ${className}`}>
      <g transform={flip ? `translate(${W} 0) scale(-1 1)` : undefined}>
        {question && (
          <g fill="none" stroke="var(--tp-ink)" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" transform="translate(88 -2)">
            <path d="M0 -4 C 0 -19, 24 -19, 24 -4 C 24 8, 12 9, 12 19" />
            <circle cx="12" cy="30" r="2.2" fill="var(--tp-ink)" />
          </g>
        )}
        {halo && <path d={OUTLINE} fill={halo} stroke={halo} strokeWidth="12" strokeLinejoin="round" />}
        <image href={cath} width={W} height={H} />
      </g>
    </svg>
  )
}
