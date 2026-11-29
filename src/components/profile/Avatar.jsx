import { avatarById, avatarFill } from '../../lib/avatars'
import { frameById } from '../../lib/frames'
import FrameArt from './FrameArt'

const SIZES = { sm: 'h-9 w-9', md: 'h-11 w-11', picker: 'h-14 w-14', lg: 'h-24 w-24' }

function Circle({ avatar, color, size, className, a11y }) {
  return (
    <span
      className={`inline-grid shrink-0 place-items-center overflow-hidden rounded-full border-2 border-tp-ink ${SIZES[size] ?? SIZES.md} ${className}`}
      style={{ backgroundColor: avatarFill(avatar, color) }}
      {...a11y}
    >
      {avatar.src
        ? <img src={avatar.src} alt="" draggable="false" className="h-full w-full object-cover" />
        : (
          <svg viewBox="0 0 40 40" className="h-[72%] w-[72%]" fill="none" stroke="#111111" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            {avatar.paths.map((d) => <path key={d} d={d} />)}
          </svg>
        )}
    </span>
  )
}

// A preset avatar: a circle with a 2px ink border on the chosen background
// colour (or the avatar's own pastel fill), with a math shape in ink or an
// illustrated drawing. Decorative by default (the username is always next to it).
// `frame` (lib/frames.js) draws a decorated ring around it (FrameArt) that
// overflows the box, so frames never change the layout. «Lápiz» is the plain circle.
export default function Avatar({ id, color = null, size = 'md', label = null, frame = null, className = '' }) {
  const avatar = avatarById(id)
  const a11y = label ? { role: 'img', 'aria-label': frame && frame !== 'lapiz' ? `${label}, marco ${frameById(frame).name}` : label } : { 'aria-hidden': 'true' }
  if (!frame || frame === 'lapiz') return <Circle avatar={avatar} color={color} size={size} className={className} a11y={a11y} />
  return (
    <span className={`relative inline-grid shrink-0 ${className}`} {...a11y}>
      <Circle avatar={avatar} color={color} size={size} className="" a11y={{}} />
      <FrameArt frame={frame} plain={size === 'sm'} />
    </span>
  )
}
