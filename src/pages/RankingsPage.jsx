import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Avatar from '../components/profile/Avatar'
import { useAuth } from '../context/useAuth'
import { usePageMeta } from '../hooks/usePageMeta'
import { apiFetch } from '../lib/api'
import { profilePath } from '../lib/profile'
import { PROPOSE_PATH } from '../lib/submissions'

// /rankings — the weekly league: who had the most problems and the most
// solutions accepted this week (live, with a countdown to Sunday midnight in
// Mexico City) and last week's champions. The top 3 of each ranking win
// bonus points and a champion frame for the following week
// (server/src/lib/rankings.js). Every person links to their Mi Espacio and
// can be followed from here.

const TYPES = [
  { slug: 'problemas', id: 'problems', label: 'Problemas', unit: ['problema aceptado', 'problemas aceptados'] },
  { slug: 'soluciones', id: 'solutions', label: 'Soluciones', unit: ['solución aceptada', 'soluciones aceptadas'] },
]
const PERIODS = [
  { slug: 'actual', id: 'week', label: 'Esta semana' },
  { slug: 'pasada', id: 'last', label: 'Semana pasada' },
]
const unitOf = (type, value) => type.unit[value === 1 ? 0 : 1]
const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// A number that counts up from 0 when it appears.
function CountUp({ value, delay = 0 }) {
  const [shown, setShown] = useState(() => (reduceMotion() ? value : 0))
  useEffect(() => {
    if (reduceMotion()) return undefined
    let frame
    let start
    const timer = setTimeout(() => {
      const step = (t) => {
        start ??= t
        const k = Math.min(1, (t - start) / 700)
        setShown(Math.round(value * (1 - (1 - k) ** 3)))
        if (k < 1) frame = requestAnimationFrame(step)
      }
      frame = requestAnimationFrame(step)
    }, delay)
    return () => { clearTimeout(timer); cancelAnimationFrame(frame) }
  }, [value, delay])
  return <span aria-hidden="true">{shown}</span>
}

// Podium: glassy blocks of different heights with a big soft number inside.
const PLACES = {
  1: { height: 'h-48 sm:h-64', delay: 360, order: 'order-2', accent: '#ffffff', face: '#ffd65a', shade: '#f5a524' },
  2: { height: 'h-40 sm:h-56', delay: 180, order: 'order-1', accent: '#ffffff', face: '#8fd3ff', shade: '#3ea2f0' },
  3: { height: 'h-36 sm:h-52', delay: 0, order: 'order-3', accent: '#ffffff', face: '#ff9fcb', shade: '#f06aa8' },
}
const BLUE = 'linear-gradient(90deg, #3d6bff, #36b6ff)'
// Frames that already have something on top (gem, crown, star): no extra crown.
const CROWNED = ['oro', 'olimpico', 'campeon-oro', 'campeon-plata', 'campeon-bronce']

// Twinkling sparkles across the hero (decoration).
const SPARKLES = [[6, 18, 18], [14, 62, 12], [26, 30, 9], [78, 20, 16], [88, 56, 20], [94, 30, 10], [64, 10, 9], [36, 8, 12], [4, 80, 10], [96, 84, 12]]
function Sparkles() {
  return SPARKLES.map(([x, y, size], i) => (
    <svg key={i} viewBox="0 0 24 24" aria-hidden="true" className="tp-twinkle pointer-events-none absolute" style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, animationDelay: `${(i % 5) * 0.45}s` }}>
      <path d="M12 0c.9 7 4.6 10.9 12 12-7.4 1.1-11.1 5-12 12-.9-7-4.6-10.9-12-12C7.4 10.9 11.1 7 12 0z" fill="#ffffff" />
    </svg>
  ))
}

// Comic-book backdrop, like the TeacherPeri poster: a sky-blue sunburst,
// halftone dots, lightning bolts and clouds along the bottom (decoration).
const RAYS = `repeating-conic-gradient(from 0deg at 50% 62%, #49b6ff 0deg 7deg, #2f9cf5 7deg 14deg)`
function ComicBackdrop() {
  return (
    <>
      <span aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: RAYS }} />
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-40" style={{ background: 'radial-gradient(#ffffff 1.2px, transparent 1.6px) 0 0 / 14px 14px', maskImage: 'radial-gradient(ellipse at 50% 62%, transparent 30%, #000 75%)', WebkitMaskImage: 'radial-gradient(ellipse at 50% 62%, transparent 30%, #000 75%)' }} />
      <svg aria-hidden="true" viewBox="0 0 120 220" className="pointer-events-none absolute -left-6 top-24 hidden h-72 sm:block">
        <path d="M70 0 20 100h34L14 220 106 84H66L96 0Z" fill="#ff5fa2" stroke="#111" strokeWidth="5" strokeLinejoin="round" />
        <path d="M74 12 38 92h28" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="5" strokeLinecap="round" />
      </svg>
      <svg aria-hidden="true" viewBox="0 0 120 220" className="pointer-events-none absolute -right-4 top-40 hidden h-64 sm:block">
        <path d="M50 0 100 100H66l40 120L14 84h40L24 0Z" fill="#ffd65a" stroke="#111" strokeWidth="5" strokeLinejoin="round" />
      </svg>
      <svg aria-hidden="true" viewBox="0 0 800 120" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-16 w-full sm:h-24">
        <path d="M0 120V70c40-30 90-30 120 0 20-40 90-50 120-10 30-40 100-40 130 0 30-35 90-35 120 0 25-40 95-45 130-5 30-35 80-30 100 5 25-25 60-25 80 0v40Z" fill="#fff" stroke="#111" strokeWidth="5" strokeLinejoin="round" />
      </svg>
    </>
  )
}

// A starburst sticker («¡1.er lugar!»), like «100% gratis» on the poster.
function Burst({ children, className = '' }) {
  return (
    <span className={`relative inline-grid h-16 w-16 place-items-center sm:h-20 sm:w-20 ${className}`}>
      <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-0 h-full w-full drop-shadow-[3px_3px_0_#111]">
        <polygon points={Array.from({ length: 24 }, (_, i) => { const r = i % 2 ? 38 : 50; const a = (i * Math.PI) / 12; return `${50 + r * Math.cos(a)},${50 + r * Math.sin(a)}` }).join(' ')} fill="#ffd65a" stroke="#111" strokeWidth="4" strokeLinejoin="round" />
      </svg>
      <span className="relative -rotate-12 text-center font-display text-[11px] font-extrabold leading-tight text-tp-ink sm:text-[13px]">{children}</span>
    </span>
  )
}

function Crown() {
  return (
    <svg viewBox="0 0 64 44" aria-hidden="true" className="h-9 w-12 drop-shadow-[0_4px_6px_rgba(180,110,0,.35)] sm:h-11 sm:w-14">
      <defs><linearGradient id="rk-crown" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe98a" /><stop offset="1" stopColor="#f5a524" /></linearGradient></defs>
      <path d="M6 40 3 12l15 11L32 3l14 20 15-11-3 28z" fill="url(#rk-crown)" />
      <circle cx="32" cy="27" r="5" fill="#fff" fillOpacity=".85" />
      <rect x="6" y="36" width="52" height="6" rx="3" fill="#f59e0b" />
    </svg>
  )
}

// «Cierra en 2 d 04:13:22», ticking every second.
function Countdown({ to }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const left = Math.max(0, new Date(to).getTime() - now)
  const days = Math.floor(left / 86400e3)
  const pad = (n) => String(n).padStart(2, '0')
  const clock = `${pad(Math.floor(left / 3600e3) % 24)}:${pad(Math.floor(left / 60e3) % 60)}:${pad(Math.floor(left / 1e3) % 60)}`
  return (
    <p className="inline-flex items-center gap-2 rounded-full border-2 border-tp-ink bg-white px-4 py-2 text-sm font-bold text-tp-ink shadow-[2px_2px_0_#111]">
      <span aria-hidden="true" className="tp-blink h-2.5 w-2.5 rounded-full bg-[#ff5fa2]" />
      <span>La semana cierra en <span className="font-bold tabular-nums">{days > 0 ? `${days} d ` : ''}{clock}</span></span>
    </p>
  )
}

const CONFETTI = ['#ffd65a', '#ffffff', '#8ee8bf', '#ffb3c7', '#bfe6ff']
function Confetti() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-x-[-50%] -top-14 bottom-0">
      {Array.from({ length: 18 }, (_, i) => (
        <span
          key={i}
          className="tp-confetti absolute block rounded-[2px]"
          style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 80}%`, width: i % 3 ? 6 : 5, height: i % 3 ? 11 : 5, background: CONFETTI[i % CONFETTI.length], animationDelay: `${(i % 7) * 0.3}s`, transform: `rotate(${i * 41}deg)` }}
        />
      ))}
    </span>
  )
}

function FollowButton({ person, auth, onSignIn, onChange }) {
  const [busy, setBusy] = useState(false)
  if (person.isMe) return null
  const toggle = async () => {
    if (!auth) { onSignIn(); return }
    setBusy(true)
    try {
      await apiFetch(`/api/profiles/${encodeURIComponent(person.user.username)}/follow`, { method: person.isFollowing ? 'DELETE' : 'PUT', token: auth.token })
      onChange(!person.isFollowing)
    } catch {
      // Leave it as it was; the next load shows the real state.
    } finally {
      setBusy(false)
    }
  }
  const look = person.isFollowing
    ? 'border-2 border-tp-ink bg-white text-tp-ink shadow-[2px_2px_0_#111]'
    : 'border-2 border-tp-ink bg-tp-yellow text-tp-ink shadow-[2px_2px_0_#111]'
  return (
    <button type="button" onClick={toggle} disabled={busy} aria-pressed={person.isFollowing} aria-label={`${person.isFollowing ? 'Dejar de seguir' : 'Seguir'} a @${person.user.username}`} className={`inline-flex min-h-9 items-center rounded-full px-4 text-[13px] font-bold transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 ${look}`}>
      {person.isFollowing ? 'Siguiendo' : 'Seguir'}
    </button>
  )
}

function PodiumSpot({ place, person, type, period, auth, onSignIn, onFollow }) {
  const { height, delay, order, accent, face, shade } = PLACES[place]
  const framed = person?.user.frame && person.user.frame !== 'lapiz'
  return (
    <li className={`flex min-w-0 flex-1 flex-col items-center justify-end ${order}`}>
      <div className="tp-pop relative mb-4 flex w-full flex-col items-center gap-2 px-1 text-center" style={{ animationDelay: `${delay + 420}ms` }}>
        {person ? (
          <>
            {place === 1 && <><Confetti /><span aria-hidden="true" className="tp-glow pointer-events-none absolute left-1/2 top-4 h-44 w-44 rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,240,170,.75) 0%, rgba(255,255,255,.2) 45%, transparent 70%)' }} /></>}
            {place === 1 && !CROWNED.includes(person.user.frame) && <span className="relative -mb-1"><Crown /></span>}
            {place === 1 && <Burst className="absolute -right-3 top-0 z-10 sm:-right-6">¡1.er<br />lugar!</Burst>}
            <Link to={profilePath(person.user.username)} aria-hidden="true" tabIndex={-1} className={`tp-bob relative ${person.user.frame?.startsWith('campeon') ? 'mb-10 mt-6' : framed ? 'my-4' : ''}`} style={{ animationDelay: `${place * 0.4}s` }}>
              <Avatar id={person.user.avatar} color={person.user.avatarColor} frame={person.user.frame} size={place === 1 ? 'lg' : 'picker'} />
            </Link>
            <Link to={profilePath(person.user.username)} className="relative max-w-full truncate rounded-full border-2 border-tp-ink bg-white px-3 py-0.5 text-[13px] font-extrabold text-tp-ink shadow-[2px_2px_0_#111] hover:bg-tp-yellow sm:text-[15px]">@{person.user.username}</Link>
            <span className="relative"><FollowButton person={person} auth={auth} onSignIn={onSignIn} onChange={onFollow} /></span>
          </>
        ) : (
          <span className="grid h-14 w-14 place-items-center rounded-full border-2 border-dashed border-white/70 text-2xl font-bold text-white/80">?</span>
        )}
      </div>
      <div className={`tp-rise relative w-full ${height}`} style={{ animationDelay: `${delay}ms` }}>
        {/* Comic block: ink outline, a shaded side and a big outlined number. */}
        <div className="relative flex h-full w-full flex-col items-center gap-1 overflow-hidden rounded-t-[14px] border-[3px] border-b-0 border-tp-ink pt-2 shadow-[5px_0_0_#111]" style={{ background: `linear-gradient(90deg, ${face} 0 78%, ${shade} 78% 100%)` }}>
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-30" style={{ background: 'radial-gradient(#ffffff 1.3px, transparent 1.7px) 0 0 / 10px 10px' }} />
          <span aria-hidden="true" className="relative font-display text-[44px] font-extrabold leading-none text-white sm:text-[56px]" style={{ WebkitTextStroke: '3px #111', paintOrder: 'stroke fill', textShadow: '3px 3px 0 #111' }}>{place}</span>
          {person
            ? <p className="relative text-center leading-tight text-tp-ink"><span className="block text-2xl font-extrabold sm:text-3xl"><CountUp value={person.value} delay={delay + 500} /><span className="sr-only">{person.value}</span></span><span className="hidden text-xs font-semibold opacity-75 sm:inline">{unitOf(type, person.value)}</span><span className="sr-only sm:hidden">{unitOf(type, person.value)}</span></p>
            : <p className="relative px-1 text-center text-[12px] font-bold leading-tight text-tp-ink">¡Puede ser tuyo!</p>}
          {person && <span className="relative mt-2 hidden rounded-full border-2 border-tp-ink px-2.5 py-0.5 text-[11px] font-extrabold text-tp-ink shadow-[2px_2px_0_#111] sm:inline sm:text-xs" style={{ background: accent }}>{period === 'last' ? 'Ganó el marco' : 'Gana el marco'}</span>}
        </div>
      </div>
    </li>
  )
}

function Row({ person, type, auth, onSignIn, onFollow, delay, max }) {
  const share = max ? Math.max(6, Math.round((person.value / max) * 100)) : 0
  return (
    <li style={{ animationDelay: delay }} className={`tp-slide flex items-center gap-3 rounded-[20px] border-[3px] border-tp-ink px-3 py-3 shadow-[4px_4px_0_#111] transition-transform hover:-translate-y-0.5 sm:gap-4 sm:px-4 ${person.isMe ? 'bg-tp-yellow-soft' : 'bg-white'}`}>
      <span className="w-8 shrink-0 text-center text-2xl font-extrabold italic text-[#1d3a8a]">{person.rank}.</span>
      <Link to={profilePath(person.user.username)} aria-hidden="true" tabIndex={-1} className="flex w-14 shrink-0 justify-center drop-shadow-[0_6px_10px_rgba(29,58,138,.18)]"><Avatar id={person.user.avatar} color={person.user.avatarColor} frame={person.user.frame} /></Link>
      <span className="min-w-0 flex-1">
        <Link to={profilePath(person.user.username)} className="block truncate text-[17px] font-semibold text-[#14213d] hover:text-[#3d6bff]">@{person.user.username}{person.isMe && <span className="ml-1.5 text-sm font-medium text-[#6b7a99]">(tú)</span>}</Link>
        <span className="mt-1.5 flex items-center gap-2">
          <span aria-hidden="true" className="block h-2 flex-1 overflow-hidden rounded-full bg-[#eef1f7]">
            <span className="tp-fill block h-full rounded-full" style={{ width: `${share}%`, background: BLUE, animationDelay: delay }} />
          </span>
          <span className="shrink-0 text-xs font-semibold text-[#6b7a99]">{person.value} <span className="hidden sm:inline">{unitOf(type, person.value)}</span></span>
        </span>
      </span>
      <FollowButton person={person} auth={auth} onSignIn={onSignIn} onChange={onFollow} />
    </li>
  )
}

const WHY_NOT = {
  team: 'El equipo no aparece en los rankings.',
  hidden: 'Elegiste no aparecer en los rankings (lo cambias en «Editar perfil»).',
  none: 'Todavía no apareces esta semana: cuando el equipo acepte un problema o una solución tuya, entras al ranking.',
}

function MyPlace({ me, type, auth, period }) {
  if (!auth || !me) return null
  return (
    <div className="sticky bottom-4 z-20 mt-6 flex items-center gap-3 rounded-[22px] border-[3px] border-tp-ink bg-white px-4 py-3 shadow-[5px_5px_0_#111]" role="status">
      <span className="grid h-11 min-w-11 place-items-center rounded-full px-2 text-lg font-extrabold text-white" style={{ background: BLUE }}>{me.rank ?? '–'}</span>
      <span className="flex w-14 shrink-0 justify-center"><Avatar id={auth.user.avatar} color={auth.user.avatarColor} frame={auth.user.frame} /></span>
      {me.rank
        ? <p className="min-w-0 flex-1 text-sm leading-5 text-[#14213d]"><span className="font-bold">Tu lugar: {me.rank}.º de {me.of}</span><br /><span className="text-[#6b7a99]">{me.value} {unitOf(type, me.value)}{period === 'week' && me.rank > 3 ? ' · ¡súbete al podio antes del domingo!' : ''}</span></p>
        : <p className="min-w-0 flex-1 text-sm leading-5 text-[#6b7a99]">{period === 'last' && me.reason === 'none' ? 'La semana pasada no apareciste en este ranking.' : (WHY_NOT[me.reason] ?? WHY_NOT.none)}</p>}
      {!me.rank && me.reason === 'none' && <Link to={PROPOSE_PATH} className="hidden shrink-0 rounded-full px-4 py-2 text-sm font-bold text-white sm:inline-flex" style={{ background: BLUE }}>Proponer</Link>}
    </div>
  )
}

const dayLabel = (date, offset = 0) => new Date(new Date(date).getTime() + offset).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', timeZone: 'America/Mexico_City' })

export default function RankingsPage() {
  usePageMeta({ title: 'Rankings', description: 'La liga semanal de TeacherPeri: quién tuvo más problemas y soluciones aceptadas, y los campeones de cada semana.' })
  const { auth, abrirModal } = useAuth()
  const [params, setParams] = useSearchParams()
  const type = TYPES.find((t) => t.slug === params.get('tipo')) ?? TYPES[0]
  const period = PERIODS.find((p) => p.slug === params.get('semana')) ?? PERIODS[0]
  const key = `${type.id}|${period.id}|${auth?.token ?? ''}`
  const [state, setState] = useState({ key: null, data: null, error: null })

  useEffect(() => {
    let active = true
    apiFetch(`/api/rankings?type=${type.id}&period=${period.id}`, { token: auth?.token })
      .then((data) => { if (active) setState({ key, data, error: null }) })
      .catch((error) => { if (active) setState({ key, data: null, error: error.message }) })
    return () => { active = false }
  }, [key, type.id, period.id, auth?.token])

  const choose = (next) => setParams({ tipo: next.type ?? type.slug, semana: next.period ?? period.slug }, { replace: true })
  const data = state.key === key ? state.data : null
  const items = data?.items ?? []
  const setFollowing = (username, isFollowing) => setState((current) => ({
    ...current,
    data: { ...current.data, items: current.data.items.map((item) => (item.user.username === username ? { ...item, isFollowing } : item)) },
  }))
  const spotProps = (person) => ({ person, type, period: period.id, auth, onSignIn: () => abrirModal(), onFollow: (on) => setFollowing(person.user.username, on) })
  const top = [1, 2, 3].map((place) => items[place - 1])

  return (
    <>
      <Navbar />
      <main className="bg-[#f4f7fd] text-tp-ink">
        <section aria-labelledby="rankings-title" className="relative overflow-hidden border-b-[3px] border-tp-ink bg-[#3aa8ff] pb-6 pt-28 sm:pb-8 sm:pt-32">
          <ComicBackdrop />
          <Sparkles />
          <div className="relative mx-auto flex max-w-[880px] flex-col items-center px-4 text-center">
            <p className="-rotate-3 rounded-[10px] border-[3px] border-tp-ink bg-tp-yellow px-4 py-1 font-display text-sm font-extrabold uppercase tracking-[0.14em] text-tp-ink shadow-[3px_3px_0_#111]">¡Liga semanal!</p>
            <h1 id="rankings-title" className="mt-2 -rotate-2 font-display text-[48px] font-extrabold leading-none tracking-[-0.03em] text-white sm:text-[72px]" style={{ WebkitTextStroke: '5px #111', paintOrder: 'stroke fill', textShadow: '6px 6px 0 #111' }}>Rankings</h1>

            <div role="group" aria-label="Qué ranking ver" className="mt-5 inline-flex gap-2 rounded-full border-[3px] border-tp-ink bg-white p-1.5 shadow-[4px_4px_0_#111]">
              {TYPES.map((t) => {
                const on = t.id === type.id
                return (
                  <button key={t.id} type="button" aria-pressed={on} onClick={() => choose({ type: t.slug })} className={`min-h-11 rounded-full px-5 font-display text-[16px] font-extrabold transition-colors sm:text-[18px] ${on ? 'bg-[#ff5fa2] text-white' : 'text-tp-ink hover:bg-tp-yellow-soft'}`}>
                    {t.label}
                  </button>
                )
              })}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <div className="inline-flex rounded-full border-2 border-tp-ink bg-white p-1 shadow-[2px_2px_0_#111]" role="group" aria-label="Semana">
                {PERIODS.map((p) => (
                  <button key={p.id} type="button" aria-pressed={p.id === period.id} onClick={() => choose({ period: p.slug })} className={`min-h-9 rounded-full px-4 text-sm font-semibold transition-colors ${p.id === period.id ? 'bg-tp-ink text-white' : 'text-tp-ink hover:bg-tp-yellow-soft'}`}>{p.label}</button>
                ))}
              </div>
              {data && period.id === 'week' && <Countdown to={data.to} />}
              {data && period.id === 'last' && <p className="rounded-full border-2 border-tp-ink bg-tp-yellow px-4 py-2 text-sm font-extrabold text-tp-ink shadow-[2px_2px_0_#111]">Campeones del {dayLabel(data.from)} al {dayLabel(data.to, -1)}</p>}
            </div>

            <div key={key} className="mt-2 w-full max-w-[600px]" aria-live="polite">
              {state.error && <p className="mb-6 rounded-[16px] bg-white p-4 text-left">{state.error}</p>}
              {!data && !state.error && <p className="pb-16 font-bold text-white" style={{ textShadow: '2px 2px 0 #111' }}>Preparando el podio…</p>}
              {data && (
                <ol aria-label={`Podio de ${type.label.toLowerCase()}`} className="flex items-end">
                  {top.map((person, i) => <PodiumSpot key={i} place={i + 1} {...spotProps(person)} />)}
                </ol>
              )}
            </div>
          </div>
        </section>

        {/* The list rises over the hero like a sheet. */}
        <div className="relative z-10 bg-[#f4f7fd] pb-24 pt-4">
          <div className="mx-auto max-w-[640px] px-4 pt-6">
            {/* How the league works, in a speech bubble (like the poster's), under the podium. */}
            <div className="relative mb-8 rounded-[26px] border-[3px] border-tp-ink bg-white px-5 py-3 text-center text-[15px] font-semibold leading-6 text-tp-ink shadow-[4px_4px_0_#111] sm:text-base">
              <span aria-hidden="true" className="absolute -top-[14px] left-1/2 h-6 w-6 -translate-x-1/2 rotate-45 border-l-[3px] border-t-[3px] border-tp-ink bg-white" />
              Cada semana gana quien tenga más problemas o soluciones aceptadas. El podio se lleva un <span className="rounded-md bg-tp-yellow px-1">marco de campeón</span> para lucirlo toda la semana siguiente.
            </div>
            {data && items.length === 0 && (
              <div className="rounded-[24px] bg-white p-6 text-center shadow-[0_10px_30px_rgba(29,58,138,.1)]">
                <p className="font-display text-2xl font-extrabold text-[#14213d]">¡El podio está vacío!</p>
                <p className="mt-2 leading-7 text-[#6b7a99]">{period.id === 'last' ? 'La semana pasada nadie sumó en este ranking.' : 'Nadie ha sumado esta semana todavía: el primero se lleva el podio.'}</p>
                <Link to={PROPOSE_PATH} className="mt-4 inline-flex min-h-11 items-center rounded-full px-6 font-bold text-white shadow-[0_8px_18px_rgba(61,107,255,.35)]" style={{ background: BLUE }}>Proponer un problema</Link>
              </div>
            )}
            {items.length > 3 && (
              <ol aria-label="Del 4.º al 10.º lugar" className="flex flex-col gap-3">
                {items.slice(3).map((person, i) => <Row key={person.user.username} delay={`${0.9 + i * 0.06}s`} max={items[0].value} {...spotProps(person)} />)}
              </ol>
            )}
            {data && <MyPlace me={data.me} type={type} auth={auth} period={period.id} />}
            <p className="mt-8 text-center text-sm leading-6 text-[#6b7a99]">Solo cuenta lo que el equipo acepta. La semana va de lunes a domingo (hora de la Ciudad de México). Si prefieres no salir aquí, márcalo en «Editar perfil».</p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}
