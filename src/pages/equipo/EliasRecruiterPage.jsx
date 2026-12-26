import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { usePageMeta } from '../../hooks/usePageMeta'
import { copyFor, LANGS } from './eliasRecruiterContent'
import periArmadura from '../../assets/equipo/peri-armadura.webp'
import periVolando from '../../assets/equipo/peri-volando.webp'
import periPlanos from '../../assets/equipo/peri-planos.webp'
import periJet from '../../assets/equipo/peri-jet.webp'
import periJetPlanos from '../../assets/equipo/peri-jet-planos.webp'
import piramide from '../../assets/equipo/tgz-pyramid.webp'
import skyline from '../../assets/equipo/yyz-skyline.webp'
import reactorPi from '../../assets/equipo/reactor-pi.webp'

// Elías's portfolio page at /equipo/elias/recruiter, without the site menu.
// It is not in the navbar, the sitemap or any link on the site: Elías shares
// the URL directly. /equipo/elias (EliasPage.jsx) is a separate page.
// Everything on it lives in this file, its words (Spanish and English, side by
// side) in eliasRecruiterContent.js and its pictures in src/assets/equipo/, so
// changes here don't touch anyone else's page.
//
// It is the only page of the site with an English version. The language comes
// from ?lang=es or ?lang=en, then the visitor's last choice, then the browser.
//
// Its own look, not TeacherPeri's: Peri's workshop. Peri wears a red-and-gold
// suit of armour and the page is a calm dark lab: one card style, three fonts
// (Chakra Petch for titles, JetBrains Mono for labels and numbers, Inter for
// text) and a slim bar at the bottom with the section you are in. One story
// runs down the page: the armour is built from its blueprint as you scroll, we
// open Elías's file and his missions (olympiads), a jet made of bricks builds
// itself in the hangar and takes off, and aboard it are his flight log (school
// and jobs), his training centre (teaching), his projects and his tools. The
// page ends in the sky.
//
// Pictures: peri-armadura.webp and peri-volando.webp are the armoured Peri
// drawings cut out of their white background; peri-planos.webp is
// peri-armadura turned into a cyan blueprint (its black outlines as lines, its
// gold trims as orange circuitry). peri-jet-planos.webp is made the same way from
// peri-jet.webp, pixel for pixel, so the two line up. Redo a blueprint if its
// drawing changes.

const C = {
  void: '#04070f',
  cyan: '#5fd8ff',
  ice: '#e8f8ff',
  text: '#d3e3f3',
  muted: '#93a9c2',
  red: '#d6282f',
  redInk: '#b01c23', // red text on the boarding pass's paper
  gold: '#ffb627',
  coral: '#ff6b6b',
  ink: '#0b1020',
}
// The CV, served from public/cv/. null hides the button: set it to
// '/cv/elias-perianza-cv.pdf' once that file exists.
const CV_URL = null
const FONTS = 'https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap'
const MONO = "'JetBrains Mono', ui-monospace, monospace"
const BODY = "'Inter', ui-sans-serif, system-ui, sans-serif"

// ---------- Language ----------

const CopyContext = createContext(copyFor('es'))
const useCopy = () => useContext(CopyContext)

const LANG_KEY = 'elias-recruiter-lang'

// Without ?lang in the address: the visitor's last choice, then the browser's
// language (Spanish gets Spanish, everyone else English).
function defaultLang() {
  try {
    const saved = window.localStorage.getItem(LANG_KEY)
    if (LANGS.includes(saved)) return saved
  } catch { /* storage may be blocked */ }
  return /^es\b/i.test(window.navigator.language ?? '') ? 'es' : 'en'
}

// The page's language and a function to switch it. Switching rewrites ?lang in
// the address without reloading, and keeps what you were reading where it was:
// the two languages have different lengths, so after the switch the page
// scrolls by however much that moved.
function useLang() {
  const location = useLocation()
  const navigate = useNavigate()
  const [fallback] = useState(defaultLang)
  const asked = new URLSearchParams(location.search).get('lang')
  const lang = LANGS.includes(asked) ? asked : fallback
  const anchor = useRef(null)

  const switchTo = (next) => {
    if (next === lang) return
    try { window.localStorage.setItem(LANG_KEY, next) } catch { /* storage may be blocked */ }
    const inView = [...document.querySelectorAll('.peri-page [data-hud]')].filter((el) => el.getBoundingClientRect().top <= window.innerHeight / 2).pop()
    if (inView) {
      const box = inView.getBoundingClientRect()
      // How far through the section the middle of the screen is.
      anchor.current = { el: inView, at: (window.innerHeight / 2 - box.top) / box.height }
    }
    const search = new URLSearchParams(location.search)
    search.set('lang', next)
    navigate({ search: `?${search}`, hash: location.hash }, { replace: true })
  }

  useLayoutEffect(() => {
    const kept = anchor.current
    anchor.current = null
    if (!kept || window.scrollY === 0) return
    const box = kept.el.getBoundingClientRect()
    window.scrollTo({ top: window.scrollY + box.top + kept.at * box.height - window.innerHeight / 2, behavior: 'instant' })
  }, [lang])

  useEffect(() => {
    const before = document.documentElement.lang
    document.documentElement.lang = lang
    return () => { document.documentElement.lang = before }
  }, [lang])

  return [lang, switchTo]
}

// ---------- Motion helpers ----------

const prefersStill = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const clamp01 = (v) => Math.min(1, Math.max(0, v))

// Runs `measure` now and on every scroll and resize, at most once a frame.
function useOnScroll(measure) {
  useEffect(() => {
    let frame = 0
    const run = () => { frame = 0; measure() }
    const queue = () => { if (!frame) frame = requestAnimationFrame(run) }
    run()
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    return () => {
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
      cancelAnimationFrame(frame)
    }
  }, [measure])
}

// For a tall section whose stage sticks to the screen: writes how far along
// it is as --p on the section (0 when its top reaches the top of the screen,
// 1 when its bottom reaches the bottom) and hands it to onChange. The CSS
// below turns --p into the animation. With reduced motion it stays at
// `still`: one calm frame, and the section is no taller than its stage.
function useStageProgress(ref, still, onChange) {
  const measure = useCallback(() => {
    const el = ref.current
    if (!el) return
    let p = still
    if (!prefersStill()) {
      const r = el.getBoundingClientRect()
      const span = r.height - window.innerHeight
      p = span > 0 ? clamp01(-r.top / span) : 1
    }
    el.style.setProperty('--p', p.toFixed(4))
    onChange(p)
  }, [ref, still, onChange])
  useOnScroll(measure)
}

// ---------- Small pieces ----------

// The mono labels are in capitals, but a capital π is Π: this keeps it small.
const keepPi = (text) => String(text).split('π').flatMap((part, i) => (i ? [<span key={i} className="normal-case">π</span>, part] : [part]))

function Kicker({ children, className = '', color = C.cyan }) {
  return <p className={`peri-mono text-[13px] ${className}`} style={{ color }}><span aria-hidden="true">// </span>{keepPi(children)}</p>
}

// room: a little smaller on phones, to fit inside a room of the ship. half:
// smaller on wide screens, for a title that only has half the width.
function SectionHead({ id, kicker, title, children, center = false, room = false, half = false }) {
  return (
    <div className={center ? 'text-center' : ''}>
      <Kicker>{kicker}</Kicker>
      <h2 id={id} className={`peri-display peri-glow mt-2 text-balance font-bold uppercase leading-[.95] ${room ? 'text-[clamp(28px,6.4vw,76px)]' : half ? 'text-[clamp(38px,5.6vw,70px)]' : 'text-[clamp(40px,6.4vw,76px)]'}`} style={{ color: C.ice }}>{title}</h2>
      {children && <p className={`mt-4 max-w-[620px] text-[16px] leading-7 ${center ? 'mx-auto text-balance' : 'text-pretty'}`} style={{ color: C.muted }}>{children}</p>}
    </div>
  )
}

const BTN = 'peri-display inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 text-[15px] sm:px-5 font-bold transition-transform hover:-translate-y-0.5'
const BTN_GOLD = { background: C.gold, color: C.ink }
const BTN_LINE = { border: '1px solid rgba(95,216,255,.35)', color: C.ice }

// The ↗ of links that open in a new tab, drawn because the fonts don't have it.
function OutArrow() {
  return <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-2 size-3.5 shrink-0"><path d="M4 12 L12 4 M5.5 4 H12 V10.5" /></svg>
}

// Small tags: tools, stacks, concepts.
const PILL = 'rounded-md border px-2.5 py-1 text-[13px]'
const PILL_STYLE = { fontFamily: MONO, borderColor: 'rgba(95,216,255,.2)', background: 'rgba(95,216,255,.05)', color: C.text }

// A rounded label with a dot: the status in the hero, the reactor's charge.
function Chip({ dot, className = '', children }) {
  return (
    <p className={`inline-flex items-center gap-2.5 rounded-full border px-4 py-1.5 text-[13px] ${className}`} style={{ fontFamily: MONO, borderColor: 'rgba(6,182,212,.25)', background: 'rgba(7,11,20,.85)', color: C.text }}>
      <span aria-hidden="true" className="size-2 rounded-full" style={{ background: dot }} />{children}
    </p>
  )
}

// A line of light that carries the story from one section to the next.
function Conduit({ to }) {
  const { transfer } = useCopy()
  return (
    <div aria-hidden="true" className="relative mx-auto mb-5 flex h-24 w-full flex-col items-center">
      <span className="absolute left-1/2 top-0 h-16 w-px -translate-x-1/2" style={{ background: `linear-gradient(transparent, ${C.cyan}88, transparent)` }} />
      <span className="absolute left-1/2 top-0 h-6 w-[3px] -translate-x-1/2 rounded-full motion-safe:animate-[peri-flow_2.4s_linear_infinite]" style={{ background: C.ice, boxShadow: `0 0 12px 2px ${C.cyan}` }} />
      <span className="peri-mono absolute bottom-0 whitespace-nowrap text-[13px]" style={{ color: `${C.cyan}cc` }}>▼ {transfer.to} {transfer[to]}</span>
    </div>
  )
}

// A targeting ring, drawn behind Peri. The two rings that turn are separate
// <svg>s, so the browser just rotates them (no repainting every frame).
function Reticle({ className = '' }) {
  const ring = 'absolute inset-0 h-full w-full'
  return (
    <div aria-hidden="true" className={`aspect-square ${className}`}>
      <svg viewBox="0 0 400 400" fill="none" stroke={C.cyan} className={ring}>
        <circle cx="200" cy="200" r="194" strokeOpacity=".16" />
        <circle cx="200" cy="200" r="122" strokeOpacity=".14" strokeDasharray="2 7" />
        <path d="M200 0 V18 M200 382 V400 M0 200 H18 M382 200 H400" strokeOpacity=".6" strokeWidth="2" />
      </svg>
      <svg viewBox="0 0 400 400" fill="none" stroke={C.cyan} className={`${ring} motion-safe:animate-[peri-spin_48s_linear_infinite]`}>
        <circle cx="200" cy="200" r="176" strokeOpacity=".55" strokeWidth="2" strokeDasharray="70 16 8 16" />
      </svg>
      <svg viewBox="0 0 400 400" fill="none" stroke={C.cyan} className={`${ring} motion-safe:animate-[peri-spin_30s_linear_infinite_reverse]`}>
        {Array.from({ length: 72 }, (_, i) => {
          const a = (i / 72) * Math.PI * 2
          const r1 = i % 6 ? 152 : 144
          return <line key={i} x1={200 + Math.cos(a) * r1} y1={200 + Math.sin(a) * r1} x2={200 + Math.cos(a) * 158} y2={200 + Math.sin(a) * 158} strokeOpacity={i % 6 ? 0.35 : 0.8} />
        })}
      </svg>
    </div>
  )
}

// The soft light on the floor under Peri.
function Platform({ className = '' }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none ${className}`}>
      <div className="absolute inset-0 rounded-[50%]" style={{ background: 'radial-gradient(closest-side, rgba(34,211,238,.3), transparent)' }} />
      <div className="absolute inset-x-[22%] inset-y-[26%] rounded-[50%] border" style={{ borderColor: 'rgba(95,216,255,.4)' }} />
    </div>
  )
}

// Medals as small hexagons, like Peri's reactor.
const MEDAL = { gold: C.gold, silver: '#d6dee9', bronze: '#d98a4e' }
function MedalHex({ kind, className = 'h-6 w-6' }) {
  const d = 'M16 2 L28 9 V23 L16 30 L4 23 V9 Z'
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={`shrink-0 ${className}`}>
      {MEDAL[kind] && <><path d={d} fill={MEDAL[kind]} stroke={C.ink} strokeWidth="2" strokeLinejoin="round" /><path d="M16 9 L22 12.5 V19.5 L16 23 L10 19.5 V12.5 Z" fill="none" stroke="white" strokeOpacity=".7" strokeWidth="1.6" /></>}
      {kind === 'mention' && <path d={d} fill="none" stroke={C.cyan} strokeWidth="2" strokeLinejoin="round" />}
      {/* selected for a team: a check inside */}
      {kind === 'team' && <><path d={d} fill={`${C.cyan}33`} stroke={C.cyan} strokeWidth="2" strokeLinejoin="round" /><path d="M11 16.5 L14.5 20 L21 12.5" fill="none" stroke={C.ice} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></>}
      {!kind && <path d={d} fill="none" stroke={C.cyan} strokeWidth="2" strokeLinejoin="round" strokeDasharray="3 3" />}
    </svg>
  )
}

// ---------- Helmet display ----------

// A slim bar along the bottom (hidden on phones): the section you are in and
// how far down the page you are.
function Hud() {
  const copy = useCopy()
  const pct = useRef(null)
  const [where, setWhere] = useState(null)
  const measure = useCallback(() => {
    const max = document.documentElement.scrollHeight - window.innerHeight
    const p = max > 0 ? clamp01(window.scrollY / max) : 0
    if (pct.current) pct.current.textContent = String(Math.round(p * 100)).padStart(3, '0')
  }, [])
  useOnScroll(measure)
  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setWhere(e.target.dataset.hud)
    }, { rootMargin: '-45% 0px -54% 0px' })
    document.querySelectorAll('.peri-page [data-hud]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
  return (
    <div aria-hidden="true" className="peri-mono pointer-events-none fixed inset-x-0 bottom-0 z-30 hidden h-9 items-center justify-between border-t px-6 text-[12px] md:flex" style={{ borderColor: 'rgba(6,182,212,.2)', background: 'rgba(4,7,15,.94)', color: C.text }}>
      <span className="flex items-center gap-2.5"><span className="size-2 rounded-full" style={{ background: C.gold }} />{copy[where ?? 'hero'].hud}</span>
      <span><span ref={pct}>000</span>%</span>
    </div>
  )
}

// ---------- Sections ----------

// The quick-access pill, fixed at the top right of the whole page. On phones it
// slides away while you scroll down, so it never sits on a title, and comes
// back as soon as you scroll up.
function QuickAccess({ lang, onSwitch }) {
  const { pill } = useCopy()
  const last = useRef(0)
  const [hidden, setHidden] = useState(false)
  const measure = useCallback(() => {
    const y = window.scrollY
    if (Math.abs(y - last.current) < 8) return
    setHidden(y > last.current && y > 80)
    last.current = y
  }, [])
  useOnScroll(measure)
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-40">
      <div className="mx-auto flex max-w-[1180px] justify-end px-5 pt-4 sm:px-8">
        <div className={`pointer-events-auto mr-2 mt-[7px] flex h-[46px] items-center rounded-full border px-1 transition-transform duration-300 focus-within:translate-y-0 sm:translate-y-0 ${hidden ? '-translate-y-24' : ''}`} style={{ borderColor: 'rgba(6,182,212,.3)', background: 'rgba(7,11,20,.92)' }}>
          <div role="group" aria-label={pill.language} className="flex items-center text-[14px] font-bold" style={{ fontFamily: MONO }}>
            {LANGS.map((code, i) => (
              <span key={code} className="flex items-center">
                {i > 0 && <span aria-hidden="true" style={{ color: C.muted }}>|</span>}
                <button type="button" lang={code} aria-label={code === 'es' ? 'Español' : 'English'} aria-pressed={lang === code} onClick={() => onSwitch(code)} className={`min-h-11 min-w-11 cursor-pointer rounded-full ${lang === code ? '' : 'hover:underline'}`} style={{ color: lang === code ? C.gold : C.muted }}>{code.toUpperCase()}</button>
              </span>
            ))}
          </div>
          {CV_URL && <a href={CV_URL} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center rounded-full px-4 text-[14px] font-bold" style={{ fontFamily: MONO, color: C.ice }}>CV<OutArrow /></a>}
        </div>
      </div>
    </div>
  )
}

// The first screen: who Elías is, where to go and three numbers. The row at the
// top leaves room on the right for the quick-access pill, which stays fixed
// there (see QuickAccess).
function Hero() {
  const { hero } = useCopy()
  const ref = useRef(null)
  // The rig tilts a little towards the pointer, like a hologram.
  useEffect(() => {
    const el = ref.current
    if (!el || prefersStill() || !window.matchMedia('(pointer: fine)').matches) return undefined
    let frame = 0
    const move = (e) => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        const r = el.getBoundingClientRect()
        el.style.setProperty('--mx', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3))
        el.style.setProperty('--my', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3))
      })
    }
    el.addEventListener('pointermove', move)
    return () => { el.removeEventListener('pointermove', move); cancelAnimationFrame(frame) }
  }, [])
  return (
    <header ref={ref} data-hud="hero" className="relative overflow-hidden">
      <div className="mx-auto max-w-[1180px] px-5 pb-8 pt-4 sm:px-8">
        <div className="flex h-[60px] items-center gap-8 rounded-2xl border px-5" style={{ borderColor: 'rgba(6,182,212,.15)', background: 'rgba(7,11,20,.85)' }}>
          <Link to="/" className="peri-display inline-flex min-h-11 items-center text-[19px] font-bold" style={{ color: C.ice }}>TeacherPeri</Link>
          <nav aria-label={hero.navLabel} className="hidden flex-1 justify-center gap-6 pr-24 md:flex">
            {hero.nav.map(([href, label]) => <a key={href} href={href} className="inline-flex min-h-11 items-center px-2 text-[15px] hover:underline" style={{ color: C.muted }}>{label}</a>)}
          </nav>
        </div>

        <div className="mt-10 grid items-center gap-12 md:mt-12 md:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <div>
            <Chip dot="#34d399">{hero.status}</Chip>
            <h1 className="peri-display peri-glow mt-8 text-[clamp(76px,11.5vw,150px)] font-bold uppercase leading-[.9] tracking-[-.01em]" style={{ color: C.ice }}>Elías</h1>
            <p className="mt-4 text-[20px] font-semibold sm:text-[22px]" style={{ color: C.ice }}>{hero.alias} <span style={{ color: C.gold }}>TeacherPeri</span></p>
            <p className="mt-4 max-w-[500px] text-pretty text-[17px] leading-8" style={{ color: C.muted }}>{hero.text}</p>
            <div className="mt-7 flex flex-wrap gap-2.5 sm:gap-3">
              <a href="#carga" className={BTN} style={BTN_GOLD}>{hero.projects} →</a>
              <a href="#ensamblaje" className={BTN} style={BTN_LINE}>{hero.tour} ↓</a>
            </div>
            <dl className="mt-8 grid max-w-[520px] grid-cols-3 gap-4 border-t pt-6" style={{ borderColor: 'rgba(95,216,255,.15)' }}>
              {hero.stats.map(([value, label]) => (
                <div key={label} className="flex flex-col-reverse justify-end gap-1.5">
                  <dt className="text-[13px] leading-5" style={{ color: C.muted }}>{label}</dt>
                  <dd className="text-[26px] font-bold leading-none sm:text-[30px]" style={{ fontFamily: MONO, color: C.ice }}>{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="text-center" style={{ transform: 'perspective(1000px) rotateY(calc(var(--mx, 0) * 5deg)) rotateX(calc(var(--my, 0) * -4deg))', transition: 'transform .3s ease-out' }}>
            <div className="relative mx-auto aspect-square w-full max-w-[470px]">
              <div aria-hidden="true" className="absolute inset-0 rounded-full" style={{ background: 'radial-gradient(closest-side, rgba(34,211,238,.13), transparent)' }} />
              <Reticle className="absolute inset-0" />
              <img data-peri src={periArmadura} alt={hero.periAlt} className="absolute inset-x-0 top-[10%] mx-auto h-[80%] w-auto motion-safe:animate-[peri-bob_6s_ease-in-out_infinite]" />
            </div>
            <Chip dot={C.cyan} className="mt-4">{hero.reactor}</Chip>
          </div>
        </div>
      </div>
    </header>
  )
}

function Now() {
  const { now } = useCopy()
  return (
    <section data-hud="now" aria-labelledby="ahora" className="relative mx-auto max-w-[1180px] px-5 pt-4 sm:px-8">
      <h2 id="ahora" className="peri-mono text-center text-[12px]" style={{ color: C.cyan }}>// {now.title}</h2>
      <ul className="mt-4 flex flex-wrap justify-center gap-3">
        {now.items.map((t) => (
          <li key={t} className="rounded-lg flex items-center gap-2.5 border px-4 py-2 text-[15px]" style={{ borderColor: 'rgba(95,216,255,.18)', background: 'rgba(7,11,20,.85)' }}>
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: C.gold }} />{t}
          </li>
        ))}
      </ul>
    </section>
  )
}

function Assembly() {
  const { assembly } = useCopy()
  const ref = useRef(null)
  const pct = useRef(null)
  const onChange = useCallback((p) => {
    if (pct.current) pct.current.textContent = String(Math.round(clamp01((p - 0.06) / 0.78) * 100)).padStart(3, '0')
  }, [])
  useStageProgress(ref, 1, onChange)
  return (
    <section ref={ref} id="ensamblaje" data-hud="assembly" aria-labelledby="ensamblaje-titulo" className="peri-assembly peri-stage-wrap relative h-[215vh]" style={{ '--p': 0 }}>
      <div className="peri-stage sticky top-0 flex h-[100svh] items-center overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(ellipse 50% 60% at 70% 50%, ${C.cyan}14, transparent 70%)` }} />
        <div className="relative mx-auto grid w-full max-w-[1180px] items-center gap-4 px-5 sm:px-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-10">
          <div>
            <SectionHead id="ensamblaje-titulo" kicker={assembly.kicker} title={assembly.title} half>
              <span className="hidden sm:inline">{assembly.text}</span>
            </SectionHead>
            <p className="peri-mono mt-4 flex items-baseline gap-4 text-[13px] md:mt-7 md:text-[15px]" style={{ color: C.muted }}>{assembly.armour} <span className="font-bold tracking-normal" style={{ color: C.ice }}><span ref={pct} className="text-[28px] md:text-[40px]">000</span>%</span></p>
            <ul className="mt-2 md:mt-4" aria-label={assembly.systemsLabel}>
              {assembly.systems.map((s) => (
                <li key={s.name} className="flex items-center justify-between gap-4 border-b py-1.5 md:py-2.5" style={{ borderColor: 'rgba(95,216,255,.15)', '--t': s.at }}>
                  <span className="peri-mono shrink-0 text-[12px] font-bold md:text-[14px]" style={{ color: C.ice }}>{keepPi(s.name)}</span>
                  <span className="inline-grid items-center text-right">
                    <span className="peri-sys-wait peri-mono [grid-area:1/1] text-[12px] md:text-[14px]" style={{ color: C.muted }}>{assembly.waiting}</span>
                    <span className="peri-sys-ok [grid-area:1/1] text-[15px] leading-5" style={{ color: C.text }}><span style={{ color: C.gold }}>✓</span> {s.ok}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="peri-rig relative mx-auto">
            <Reticle className="absolute left-1/2 top-1/2 w-[190%] max-w-none -translate-x-1/2 -translate-y-1/2 opacity-45" />
            <Platform className="absolute -bottom-[6%] left-1/2 h-[14%] w-[130%] -translate-x-1/2" />
            <img src={periPlanos} alt="" className="peri-blueprint absolute inset-0 h-full w-full motion-safe:animate-[peri-glitch_5s_linear_infinite]" />
            <img data-peri src={periArmadura} alt={assembly.alt} className="peri-armour absolute inset-0 h-full w-full" />
            <div aria-hidden="true" className="peri-head absolute inset-0">
              <span className="absolute -inset-x-[18%] top-0 h-[3px]" style={{ background: `linear-gradient(90deg, transparent, ${C.gold}, #fff, ${C.gold}, transparent)`, boxShadow: `0 0 18px 4px ${C.gold}66` }} />
            </div>
            <p aria-hidden="true" className="peri-ready peri-display absolute -bottom-[16%] left-1/2 w-max -translate-x-1/2 rounded-lg border px-4 py-1.5 text-[14px] font-bold uppercase tracking-[.12em]" style={{ borderColor: C.gold, color: C.gold, background: `${C.void}cc` }}>{assembly.ready}</p>
          </div>
        </div>
      </div>
    </section>
  )
}

function Dossier() {
  const { file, route, thousands } = useCopy()
  return (
    <section id="expediente" data-hud="file" aria-labelledby="expediente-titulo" className="mx-auto max-w-[1180px] px-5 sm:px-8">
      <SectionHead id="expediente-titulo" kicker={file.kicker} title={file.title} />
      <div className="mt-10 grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <div className="peri-panel p-6">
          <div className="flex items-center gap-4">
            <div className="size-20 shrink-0 overflow-hidden" style={{ clipPath: 'polygon(25% 3%, 75% 3%, 100% 50%, 75% 97%, 25% 97%, 0 50%)', background: '#0b2238' }}>
              <img data-peri src={periPlanos} alt="" loading="lazy" className="max-w-none" style={{ height: '290%', marginLeft: '-46%', marginTop: '-2%' }} />
            </div>
            <div>
              <p className="peri-mono text-[13px]" style={{ color: C.cyan }}>{file.id}</p>
              <p className="peri-display text-[34px] font-bold uppercase leading-none" style={{ color: C.ice }}>Elías</p>
              <p className="peri-display text-[16px] font-semibold" style={{ color: C.gold }}>TeacherPeri</p>
            </div>
          </div>
          <dl className="mt-6 grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-2.5 text-[15px]">
            {file.facts.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="peri-mono pt-0.5 text-[13px]" style={{ color: C.muted }}>{k}</dt>
                <dd className="font-semibold" style={{ color: C.ice }}>{v}</dd>
              </div>
            ))}
          </dl>
          <dl className="peri-mono mt-6 flex flex-wrap justify-between gap-x-4 gap-y-3 border-t pt-4 text-[12px]" style={{ borderColor: `${C.cyan}22` }}>
            {[[file.route, `${route.from.code} → ${route.to.code}`], [file.distance, `${grouped(route.km, thousands)} km`], file.olympiads].map(([k, v]) => (
              <div key={k}><dt style={{ color: C.muted }}>{k}</dt><dd className="mt-0.5" style={{ color: C.cyan }}>{v}</dd></div>
            ))}
          </dl>
        </div>
        <div className="peri-panel p-6 sm:p-8">
          <p className="peri-mono flex items-center gap-2 text-[13px]" style={{ color: C.gold }}>
            <span aria-hidden="true" className="size-1.5 rounded-full motion-safe:animate-[peri-pulse_1.2s_ease-in-out_infinite]" style={{ background: C.red }} />{file.incoming}
          </p>
          <div className="mt-4 flex flex-col gap-5 text-[16px] leading-7 sm:text-[17px] sm:leading-8">
            {file.bio.map((text, i) => <p key={i}>{text}</p>)}
          </div>
          <p className="peri-mono mt-6 text-[12px]" style={{ color: C.muted }}>{file.end}<span aria-hidden="true" className="ml-1 inline-block h-3.5 w-2 align-[-2px] motion-safe:animate-[peri-caret_1s_steps(1)_infinite]" style={{ background: C.cyan }} /></p>
        </div>
      </div>
      <h3 className="peri-mono mt-10 text-center text-[12px]" style={{ color: C.gold }}>// {file.honoursTitle}</h3>
      <ul className="mt-5 grid gap-3 sm:auto-rows-fr sm:grid-cols-2 lg:grid-cols-4">
        {file.honours.map(([kind, text]) => (
          <li key={text} className="flex items-center gap-3 rounded-[10px] border p-4 text-[15px] leading-6" style={{ borderColor: kind === 'gold' ? 'rgba(255,182,39,.3)' : 'rgba(95,216,255,.4)', background: 'rgba(7,11,20,.85)' }}>
            <MedalHex kind={kind} className="h-6 w-6" />{text}
          </li>
        ))}
      </ul>
    </section>
  )
}

// The two parts of a card share their rows with the card beside it, so the
// medal lists start on the same line.
function MissionCard({ m, compact = false }) {
  const { missions } = useCopy()
  return (
    <li className={`peri-panel row-span-2 grid grid-rows-subgrid gap-0 ${compact ? 'p-5' : 'p-6'}`}>
      <div>
        <div className="peri-mono flex justify-between gap-3 text-[13px]" style={{ color: C.cyan }}>
          <span>{missions.mission}</span><span>{m.medals.length} {m.medals.length === 1 ? missions.entry : missions.entries}</span>
        </div>
        <h3 className={`peri-display mt-3 font-bold uppercase leading-none ${compact ? 'text-[24px]' : 'text-[34px]'}`} style={{ color: C.ice }}>{m.title}</h3>
        <p className="mt-2 text-[15px] leading-6" style={{ color: C.muted }}>{m.full}</p>
        {m.about && <p className="mt-3 text-[16px] leading-7">{m.about}</p>}
      </div>
      <div className="mt-4">
        <ul className="flex flex-col gap-2">
          {m.medals.map(([kind, text]) => (
            <li key={text} className="flex items-center gap-3 rounded-md px-3 py-2 text-[15px] leading-6" style={{ background: 'rgba(95,216,255,.05)' }}>
              <MedalHex kind={kind} />{text}
            </li>
          ))}
        </ul>
        {m.extra && <p className="mt-3 text-[15px] leading-6" style={{ color: C.gold }}>{m.extra}</p>}
      </div>
    </li>
  )
}

function Missions() {
  const { missions } = useCopy()
  return (
    <section id="misiones" data-hud="missions" aria-labelledby="misiones-titulo" className="mx-auto max-w-[1180px] px-5 sm:px-8">
      <SectionHead id="misiones-titulo" kicker={missions.kicker} title={missions.title} center>
        {missions.text}
      </SectionHead>
      <ul className="mx-auto mt-9 grid max-w-[940px] items-stretch gap-6 md:grid-cols-2">
        {missions.main.map((m) => <MissionCard key={m.title} m={m} />)}
      </ul>
      <details className="peri-more group mt-8">
        <summary className="peri-display rounded-lg mx-auto flex min-h-11 w-fit cursor-pointer list-none items-center gap-2 px-5 text-[15px] font-bold" style={BTN_LINE}>
          <span className="group-open:hidden">{missions.more}</span><span className="hidden group-open:inline">{missions.less}</span>
          <span aria-hidden="true" className="transition-transform group-open:rotate-180">▾</span>
        </summary>
        <ul className="mt-6 grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {missions.others.map((m) => <MissionCard key={m.title} m={m} compact />)}
        </ul>
      </details>
      <dl className="peri-panel mx-auto mt-8 grid max-w-[760px] grid-cols-2 text-center sm:grid-cols-4">
        {missions.tally.map(([k, v]) => (
          <div key={k} className="flex flex-col-reverse gap-1.5 border-[#5fd8ff22] px-2 py-4 sm:[&:not(:first-child)]:border-l">
            <dt className="peri-mono text-[12px] sm:text-[13px]" style={{ color: C.muted }}>{k}</dt>
            <dd className="peri-display text-[34px] font-bold leading-none" style={{ color: C.ice }}>{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

// Adds `is-on` to the element the first time its top rises past 70% of the
// screen;
// the CSS hangs its entrance on that class (lines that draw themselves,
// penguins that light up). With reduced motion it is on from the start.
function useReveal(ref) {
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    if (prefersStill()) {
      el.classList.add('is-on')
      return undefined
    }
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      el.classList.add('is-on')
      io.disconnect()
    }, { rootMargin: '0px 0px -30% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [ref])
}

// A geometry hologram rising from a glowing table: a triangle with its
// circumcircle, its three angle bisectors meeting at the incentre I, and the
// incircle. The points are computed, not eyeballed: I = (aA + bB + cC)/(a+b+c),
// r = area / s, and each bisector ends where it divides the opposite side in
// the ratio of the adjacent sides.
function Holotable({ className = '' }) {
  const { training } = useCopy()
  const draw = (dl) => ({ className: 'peri-draw', pathLength: 1, style: { '--dl': `${dl}s` } })
  const pop = (dl) => ({ className: 'peri-pop', style: { '--dl': `${dl}s` } })
  const label = { fontFamily: MONO, fontSize: 20 }
  return (
    <svg viewBox="0 0 560 600" role="img" aria-label={training.diagram} className={className}>
      <defs>
        <linearGradient id="peri-beam" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={C.cyan} stopOpacity=".3" />
          <stop offset="1" stopColor={C.cyan} stopOpacity="0" />
        </linearGradient>
        <radialGradient id="peri-table">
          <stop offset="0" stopColor={C.cyan} stopOpacity=".55" />
          <stop offset=".6" stopColor={C.cyan} stopOpacity=".12" />
          <stop offset="1" stopColor={C.cyan} stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d="M200 512 L360 512 L548 14 L12 14 Z" fill="url(#peri-beam)" />
      <ellipse cx="280" cy="520" rx="250" ry="52" fill="url(#peri-table)" className="motion-safe:animate-[peri-soft_4s_ease-in-out_infinite]" />
      <g fill="none" stroke={C.cyan}>
        <ellipse cx="280" cy="520" rx="200" ry="38" strokeOpacity=".5" strokeWidth="1.5" />
        <ellipse cx="280" cy="520" rx="120" ry="22" strokeOpacity=".28" />
      </g>
      <g transform="translate(0 -46)">
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="270" cy="260.6" r="192.9" stroke={C.cyan} strokeOpacity=".55" strokeWidth="1.5" {...draw(0)} />
          <path d="M90 330 L450 330 L300 70 Z" stroke={C.ice} strokeWidth="3" {...draw(0.35)} />
          <path d="M90 330 L372.2 195.2 M450 330 L204.5 188.2 M300 70 L279.7 330" stroke={C.gold} strokeWidth="1.8" strokeOpacity=".9" {...draw(1)} />
          <circle cx="287" cy="235.9" r="94.1" stroke={C.gold} strokeWidth="2.5" {...draw(1.5)} />
          {/* the two equal halves of the angle at A */}
          <path d="M130 330 A40 40 0 0 0 126.1 312.8 M126.1 312.8 A40 40 0 0 0 115.1 298.9 M123.2 322.5 L134.9 319.8 M116.7 308.9 L126.1 301.5" stroke={C.cyan} strokeWidth="1.6" {...draw(1.9)} />
          {[[368.6, 188.8], [213.8, 176.7], [287, 330]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.5" fill={C.gold} {...pop(2)} />)}
          {[[90, 330], [450, 330], [300, 70]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" fill={C.ice} {...pop(0.9)} />)}
          <circle cx="287" cy="235.9" r="6" fill={C.gold} stroke={C.void} strokeWidth="2" {...pop(1.7)} />
          <g fill={C.ice} style={label}>
            <text x="64" y="356" {...pop(0.9)}>A</text>
            <text x="462" y="356" {...pop(0.9)}>B</text>
            <text x="316" y="78" {...pop(0.9)}>C</text>
            <text x="298" y="230" fill={C.gold} {...pop(1.7)}>I</text>
          </g>
        </g>
      </g>
    </svg>
  )
}

// Little penguins, one per person, that light up in turn.
function Cadets({ n, color, delay = 0, className = '' }) {
  return (
    <div aria-hidden="true" className={`flex flex-wrap gap-x-[5px] gap-y-1.5 ${className}`}>
      {Array.from({ length: n }, (_, i) => (
        <svg key={i} viewBox="0 0 12 16" className="peri-cadet h-[17px] w-[13px]" style={{ color, '--i': i, '--sd': `${delay}s` }}><use href="#peri-cadet" /></svg>
      ))}
    </div>
  )
}

const PATCH_ICONS = {
  globe: <><circle cx="24" cy="22" r="17" /><path d="M7 22 H41 M24 5 C 15 13, 15 31, 24 39 M24 5 C 33 13, 33 31, 24 39" /><path d="M12 12 C 18 15, 30 15, 36 12 M12 32 C 18 29, 30 29, 36 32" stroke={C.gold} /></>,
  compass: <><circle cx="24" cy="8" r="4.5" /><path d="M21.5 12 L10 42 M26.5 12 L38 42" /><path d="M8 33 C 16 43, 32 43, 40 33" stroke={C.gold} /></>,
  mic: <><rect x="17" y="3" width="14" height="23" rx="7" /><path d="M10 20 C 10 33, 38 33, 38 20 M24 32 V42 M16 42 H32" /></>,
  board: <><rect x="4" y="5" width="40" height="28" rx="2" /><path d="M14 44 L19 33 M34 44 L29 33" /><path d="M14 14 H34 M19 14 V27 M29 14 V25 C 29 27.5, 31 28, 33 26.5" stroke={C.gold} /></>,
}

// An embroidered badge: a hexagon with stitches round the edge.
function Patch({ icon, className = '' }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 132" className={className}>
      <path d="M60 4 L114 35 V97 L60 128 L6 97 V35 Z" fill="#0b1b30" stroke={C.gold} strokeWidth="5" strokeLinejoin="round" />
      <path d="M60 15 L104 40 V92 L60 117 L16 92 V40 Z" fill="none" stroke={C.cyan} strokeWidth="1.8" strokeDasharray="4 4" strokeOpacity=".85" />
      <g transform="translate(36 42)" fill="none" stroke={C.ice} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">{PATCH_ICONS[icon]}</g>
    </svg>
  )
}

function Training() {
  const { training } = useCopy()
  const ref = useRef(null)
  useReveal(ref)
  const [students, ...others] = training.squads
  return (
    <Room ref={ref} id="entrenamiento" hud="training" labelledBy="entrenamiento-titulo" floor="hex">
      <svg aria-hidden="true" className="absolute h-0 w-0">
        <symbol id="peri-cadet" viewBox="0 0 12 16">
          <path d="M6 .8 C 9 .8 10.6 3.4 10.6 6.6 L 11.2 12.4 C 11.2 14.4 9 15.4 6 15.4 C 3 15.4 .8 14.4 .8 12.4 L 1.4 6.6 C 1.4 3.4 3 .8 6 .8 Z" fill="currentColor" />
          <path d="M6 6.6 C 8.3 6.6 9.1 8.7 9.1 10.6 C 9.1 12.9 7.7 13.9 6 13.9 C 4.3 13.9 2.9 12.9 2.9 10.6 C 2.9 8.7 3.7 6.6 6 6.6 Z" fill={C.void} fillOpacity=".45" />
          <circle cx="7.6" cy="4.2" r=".95" fill={C.void} />
          <path d="M10.3 4.6 L12 5.4 L10.3 6.2 Z" fill={C.gold} />
        </symbol>
      </svg>
      <SectionHead id="entrenamiento-titulo" kicker={training.kicker} title={training.title} room>
        {training.text}
      </SectionHead>

      <div className="mt-6 grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12">
        <Holotable className="mx-auto w-full max-w-[500px]" />
        <div>
          <p className="peri-mono text-[12px]" style={{ color: C.gold }}>// {training.squadTitle}</p>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-4">
            <span className="peri-display peri-glow text-[clamp(64px,8vw,96px)] font-bold leading-none" style={{ color: C.ice }}>{students.big}</span>
            <span className="max-w-[260px] text-[16px] leading-6" style={{ color: C.text }}>{students.label}</span>
          </p>
          <Cadets n={students.n} color={C[students.color]} className="mt-4 max-w-[360px]" />
          <ul className="mt-9 grid gap-7 border-t pt-7 sm:grid-cols-3 sm:gap-5" style={{ borderColor: `${C.cyan}22` }}>
            {others.map((s, k) => (
              <li key={s.label}>
                <p className="peri-display text-[44px] font-bold leading-none" style={{ color: C[s.color] }}>{s.big}</p>
                <p className="mt-1.5 text-[15px] leading-6" style={{ color: C.muted }}>{s.label}</p>
                <Cadets n={s.n} color={C[s.color]} delay={1.2 + k * 0.4} className="mt-3" />
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* the roles: a board of badges, two columns, each badge beside its text */}
      <div className="peri-panel mt-12 p-6 sm:p-8">
        <h3 className="peri-mono text-[13px]" style={{ color: C.gold }}>{training.badges}</h3>
        <ul className="mt-6 grid gap-x-10 gap-y-8 lg:grid-cols-2">
          {training.roles.map((t) => (
            <li key={t.title} className="flex flex-col items-start gap-3 sm:flex-row sm:gap-5">
              <Patch icon={t.icon} className="w-[52px] shrink-0 sm:w-[68px]" />
              <div className="min-w-0">
                <p className="peri-mono text-[13px]" style={{ color: C.gold }}>{t.when}</p>
                <h4 className="peri-display mt-1 text-[20px] font-bold uppercase leading-tight" style={{ color: C.ice }}>{t.title}</h4>
                <p className="mt-1 text-[15px] leading-6" style={{ color: C.cyan }}>{t.where}</p>
                <p className="mt-2 text-[16px] leading-7">{t.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Room>
  )
}

// How far into the hangar's scroll the jet is finished. The CSS below uses the
// same number: --b reaches 1, PIEZAS reads 1024 and the door starts to open.
const BUILT = 0.56
const LAMPS = [8, 22, 36, 50, 64, 78, 92]

function Hangar() {
  const { hangar } = useCopy()
  const ref = useRef(null)
  const pieces = useRef(null)
  const onChange = useCallback((p) => {
    if (pieces.current) pieces.current.textContent = String(Math.round(clamp01(p / BUILT) * 1024)).padStart(4, '0')
  }, [])
  // With reduced motion: the jet stands built in the hangar.
  useStageProgress(ref, 0.62, onChange)
  return (
    <section ref={ref} id="hangar" data-hud="hangar" aria-labelledby="hangar-titulo" className="peri-hangar peri-stage-wrap relative h-[245vh]" style={{ '--p': 0 }}>
      <div className="peri-stage sticky top-0 h-[100svh] overflow-hidden" style={{ background: 'linear-gradient(#070a12, #0b0f19 60%, #0e1320)' }}>
        {/* ceiling lamps */}
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[60%]">
          {LAMPS.map((x, i) => (
            <div key={x} className={`absolute top-[5%] -translate-x-1/2 ${i % 2 ? 'hidden sm:block' : ''}`} style={{ left: `${x}%` }}>
              <div className="h-1.5 w-14 rounded-full" style={{ background: '#ffe3b0', boxShadow: '0 0 24px 6px rgba(255,182,39,.45)' }} />
              <div className="absolute left-1/2 top-1 h-[42vh] w-[22vw] -translate-x-1/2" style={{ background: 'linear-gradient(rgba(255,196,90,.10), transparent)', clipPath: 'polygon(45% 0, 55% 0, 100% 100%, 0 100%)' }} />
            </div>
          ))}
        </div>
        {/* the hangar door, opening onto the sky */}
        <div aria-hidden="true" className="absolute right-[3%] top-[45%] h-[29%] w-[34%] overflow-hidden border-x-4 border-t-4 md:top-[16%] md:h-[58%] md:w-[30%]" style={{ borderColor: '#2a3140' }}>
          <div className="absolute inset-0" style={{ background: 'linear-gradient(#0a1b44, #1d2f6e 60%, #5a3f8a)' }} />
          <div className="absolute inset-0 opacity-80" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,.9) 1px, transparent 1.6px), radial-gradient(rgba(169,236,255,.7) 1px, transparent 1.6px)', backgroundSize: '70px 70px, 110px 110px', backgroundPosition: '0 0, 35px 50px' }} />
          <div className="peri-door absolute inset-0" style={{ background: 'repeating-linear-gradient(#3a4252 0 18px, #2b313d 18px 22px)' }}>
            <div className="peri-hazard absolute inset-x-0 bottom-0 h-4" />
          </div>
        </div>
        {/* floor */}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[26%] overflow-hidden [perspective:500px]" style={{ background: '#0a0e17' }}>
          <div className="peri-hazard absolute inset-x-0 top-0 h-2.5 opacity-90" />
          <div className="absolute -inset-x-1/2 bottom-0 h-[260%] origin-bottom" style={{ transform: 'rotateX(72deg)', backgroundImage: `linear-gradient(${C.cyan}2a 1px, transparent 1px), linear-gradient(90deg, ${C.cyan}2a 1px, transparent 1px)`, backgroundSize: '70px 70px', maskImage: 'linear-gradient(to top, black, transparent 80%)', WebkitMaskImage: 'linear-gradient(to top, black, transparent 80%)' }} />
        </div>

        <div className="relative mx-auto max-w-[1180px] px-5 pt-[9vh] sm:px-8">
          <div className="max-w-[460px]">
            <Kicker color={C.gold}>{hangar.kicker}</Kicker>
            <h2 id="hangar-titulo" className="peri-display peri-glow mt-2 whitespace-nowrap text-[clamp(40px,6.4vw,76px)] font-bold uppercase leading-[.92]" style={{ color: C.ice }}>{hangar.title}</h2>
            <p className="mt-3 text-[16px] leading-7" style={{ color: C.muted }}>{hangar.text}</p>
            <dl aria-hidden="true" className="peri-mono mt-4 grid w-max grid-cols-[auto_auto] gap-x-4 gap-y-1 text-[13px] md:text-[12px]" style={{ color: C.muted }}>
              <dt>{hangar.pieces}</dt><dd style={{ color: C.ice }}><span ref={pieces}>0000</span>/1024</dd>
              <dt>{hangar.door}</dt>
              <dd className="inline-grid" style={{ color: C.ice }}><span className="peri-s1 [grid-area:1/1]">{hangar.closed}</span><span className="peri-s23 [grid-area:1/1]" style={{ color: C.gold }}>{hangar.open}</span></dd>
              <dt>{hangar.state}</dt>
              <dd className="inline-grid" style={{ color: C.ice }}><span className="peri-s1 [grid-area:1/1]">{hangar.building}</span><span className="peri-s2 [grid-area:1/1]">{hangar.ready}</span><span className="peri-s3 [grid-area:1/1]" style={{ color: C.gold }}>{hangar.takeoff}</span></dd>
            </dl>
          </div>
        </div>

        {/* The blueprint sits under the finished jet, which is uncovered from
            tail to nose; the blueprint's glow is what outlines the jet. */}
        <div className="absolute left-[8%] top-[56%] w-[86vw] md:left-[9%] md:top-[56%] md:w-[min(780px,58vw,95svh)]">
          <div className="peri-jet relative">
            <div aria-hidden="true" className="peri-flame-on absolute right-[98%] top-[58.5%] h-[20%] w-[24%] -translate-y-1/2">
              <div className="peri-flame h-full w-full origin-right motion-safe:animate-[peri-flicker_.14s_steps(2)_infinite]" />
            </div>
            <img src={periJetPlanos} alt="" width="1600" height="464" loading="lazy" className="block h-auto w-full" style={{ filter: 'drop-shadow(0 0 2px rgba(95,216,255,.7)) drop-shadow(0 0 16px rgba(34,211,238,.35))' }} />
            <img src={periJet} alt={hangar.alt} width="1600" height="464" loading="lazy" className="peri-jet-done absolute inset-0 h-full w-full" />
            <div aria-hidden="true" className="peri-jet-scan absolute inset-0">
              <span className="absolute -inset-y-[14%] left-0 w-[3px] -translate-x-1/2 rounded-full" style={{ background: `linear-gradient(transparent, ${C.cyan}, #fff, ${C.cyan}, transparent)`, boxShadow: `0 0 18px 4px ${C.cyan}88` }} />
            </div>
          </div>
        </div>
        <img data-peri src={periVolando} alt="" loading="lazy" className="peri-escort absolute bottom-[4%] left-[6%] w-[90px] md:w-[130px]" />
      </div>
    </section>
  )
}

function Cargo() {
  const { cargo } = useCopy()
  return (
    <Room id="carga" hud="cargo" labelledBy="carga-titulo" floor="mesh">
      <SectionHead id="carga-titulo" kicker={cargo.kicker} title={cargo.title} room>{cargo.text}</SectionHead>
      <ul className="mt-9 grid gap-6 lg:auto-rows-fr lg:grid-cols-2">
        {cargo.projects.map((p) => (
          <li key={p.name} className="peri-panel flex flex-col p-5 sm:p-6">
            <p className="peri-mono flex flex-wrap justify-between gap-x-4 gap-y-1 text-[12px]" style={{ color: C.muted }}><span>{p.bay}</span><span style={{ color: C.gold }}>{p.tag}</span></p>
            <h3 className="peri-display mt-2 text-[24px] font-bold uppercase leading-tight" style={{ color: C.ice }}>{p.name}</h3>
            <div className="mt-4 overflow-hidden rounded-lg border" style={{ borderColor: 'rgba(95,216,255,.15)' }}>
              {p.image
                ? <img src={p.image.src} alt={p.image.alt} loading="lazy" className="aspect-[1200/630] w-full object-cover object-top" />
                : <ProjectVisual p={p} />}
            </div>
            <p className="mt-5 leading-7">{p.what}</p>
            <div className="mt-auto pt-5">
              <ul className="flex flex-wrap gap-2">
                {p.stack.map((s) => <li key={s} className={PILL} style={PILL_STYLE}>{s}</li>)}
              </ul>
              {p.link && <a href={p.link.href} target="_blank" rel="noreferrer" className={`${BTN} mt-5`} style={p.link.primary ? BTN_GOLD : BTN_LINE}>{p.link.label}<OutArrow /></a>}
            </div>
          </li>
        ))}
      </ul>
    </Room>
  )
}

// The picture of a project that has none: a small holographic chart or flow.
function ProjectVisual({ p }) {
  const frame = 'flex w-full flex-col justify-center gap-3 bg-[#5fd8ff08] px-[6%] py-5 sm:aspect-[1200/630] sm:gap-4 sm:py-0'
  if (p.visual === 'bars') {
    return (
      <figure className={frame}>
        <figcaption className="text-[13px] sm:text-[15px]" style={{ color: C.muted }}>{p.caption}</figcaption>
        {p.bars.map(([label, value], i) => (
          <div key={label} className="grid grid-cols-[6.6rem_minmax(0,1fr)_3.2rem] items-center gap-2 text-[13px] sm:grid-cols-[8rem_minmax(0,1fr)_3.8rem] sm:gap-4 sm:text-[15px]">
            <span style={{ color: i ? C.text : C.ice }}>{label}</span>
            <span className="h-2 overflow-hidden rounded-full sm:h-2.5" style={{ background: 'rgba(95,216,255,.1)' }}>
              <span className="block h-full rounded-full" style={{ width: `${value}%`, background: i ? 'rgba(95,216,255,.4)' : C.gold }} />
            </span>
            <span className="text-right font-bold" style={{ fontFamily: MONO, color: i ? C.text : C.gold }}>{value}%</span>
          </div>
        ))}
      </figure>
    )
  }
  return (
    <figure className={`${frame} text-center`}>
      <ol className="grid grid-cols-2 gap-2 sm:gap-3">
        {p.flow.map((step, i) => (
          <li key={step} className="grid min-h-11 place-items-center rounded-md border text-[12px] sm:text-[14px]" style={{ fontFamily: MONO, ...(i === 2 ? { borderColor: C.gold, color: C.gold } : { borderColor: 'rgba(95,216,255,.3)', color: C.ice }) }}>{i + 1}. {step}</li>
        ))}
      </ol>
      <figcaption className="text-[13px] leading-5 sm:text-[15px]" style={{ color: C.muted }}>{p.caption}</figcaption>
    </figure>
  )
}

// For a section that scrolls past normally: writes how far it has gone
// through the screen as --p (0 when its top is low on the screen, 1 when its
// middle has risen to 40% of it, so the end is still in view) and hands it to
// onChange. With reduced motion it stays at 1, the finished state.
function usePassProgress(ref, onChange) {
  const measure = useCallback(() => {
    const el = ref.current
    if (!el) return
    let p = 1
    if (!prefersStill()) {
      const r = el.getBoundingClientRect()
      const vh = window.innerHeight
      p = clamp01((vh * 0.8 - r.top) / (vh * 0.4 + r.height / 2))
    }
    el.style.setProperty('--p', p.toFixed(4))
    onChange(p)
  }, [ref, onChange])
  useOnScroll(measure)
}

// 3269 → «3 269» in Spanish, «3,269» in English.
const grouped = (n, separator) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, separator)

// The two landmarks, as fractions of their pictures: x is the point the route
// touches (the top of the shrine, the tip of the CN Tower) and base, the line
// they stand on. ratio = height / width.
const PYRAMID = { src: piramide, x: 0.4997, base: 0.9615, ratio: 1143 / 1825 }
const TORONTO = { src: skyline, x: 0.4997, base: 0.9643, ratio: 1175 / 1825 }

// The map comes in two shapes: wide for big screens, square for phones. All in
// viewBox units. from/to: [x, width] of each landmark, both standing on `base`;
// route: the path Peri flies between their tops (start and end).
const MAPS = {
  wide: { w: 1200, h: 560, base: 440, from: [230, 380], to: [960, 430], route: 'M 230 219 C 400 20, 760 -10, 960 175', start: [230, 219], end: [960, 175], plane: 84, label: { y: 478, code: 28, city: 17, coord: 15 }, className: 'hidden sm:block' },
  tall: { w: 400, h: 400, base: 280, from: [92, 160], to: [300, 182], route: 'M 92 187 C 140 70, 230 40, 300 168', start: [92, 187], end: [300, 168], plane: 58, label: { y: 312, code: 26, city: 16, coord: 15, split: true }, className: 'sm:hidden' },
}

function Landmark({ map, at: [x, width], pic }) {
  const height = width * pic.ratio
  return <img src={pic.src} alt="" loading="lazy" className="absolute h-auto max-w-none" style={{ left: `${((x - width * pic.x) / map.w) * 100}%`, top: `${((map.base - height * pic.base) / map.h) * 100}%`, width: `${(width / map.w) * 100}%` }} />
}

// Code, city and coordinates, centred under a landmark. On phones the city
// takes two lines, so the two labels don't meet.
function MapLabel({ x, label, place }) {
  const city = label.split ? place.city.split(/(?<=,) /) : [place.city]
  return (
    <text x={x} y={label.y} textAnchor="middle" style={{ fontFamily: MONO }}>
      <tspan x={x} fontSize={label.code} fontWeight="700" fill={C.ice} letterSpacing="2">{place.code}</tspan>
      {city.map((line, i) => <tspan key={line} x={x} dy={label.city * (i ? 1.25 : 1.55)} fontSize={label.city} fill={C.text} style={{ fontFamily: BODY }}>{line}</tspan>)}
      <tspan x={x} dy={label.coord * 1.55} fontSize={label.coord} letterSpacing="-.3" fill={C.cyan}>{place.coord}</tspan>
    </text>
  )
}

// Peri flying from Chiapas to Toronto: the route fills in and Peri moves
// along it as the map scrolls past, turned to follow the curve. The map itself
// is never repainted: the gold route is uncovered with a clip (it only ever
// goes to the right) and Peri and the two pins are moved by the compositor.
function RouteMap({ map }) {
  const { flight, route: trip, thousands } = useCopy()
  const wrap = useRef(null)
  const route = useRef(null)
  const trail = useRef(null)
  const plane = useRef(null)
  const km = useRef(null)
  const state = useRef(null)
  const onChange = useCallback((p) => {
    const path = route.current
    const box = wrap.current
    if (!path || !plane.current || !box || !box.offsetWidth) return
    const len = path.getTotalLength()
    const at = path.getPointAtLength(len * p)
    const a = path.getPointAtLength(Math.max(0, len * p - 2))
    const b = path.getPointAtLength(Math.min(len, len * p + 2))
    // The drawing flies up and to the right, about 60° above the horizontal.
    const turn = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + 60
    const k = box.offsetWidth / map.w
    plane.current.style.transform = `translate(${(at.x * k).toFixed(1)}px, ${(at.y * k).toFixed(1)}px) translate(-50%, -60%) rotate(${turn.toFixed(1)}deg)`
    trail.current.style.clipPath = p >= 0.995 ? 'none' : `inset(-20% ${(100 - (at.x / map.w) * 100).toFixed(2)}% 0 0)`
    if (km.current) km.current.textContent = grouped(Math.round(p * trip.km), thousands)
    if (state.current) state.current.textContent = p >= 0.995 ? flight.landed : p > 0.01 ? flight.flying : flight.waiting
  }, [map.w, flight, trip.km, thousands])
  usePassProgress(wrap, onChange)
  const box = `0 0 ${map.w} ${map.h}`
  const pct = ([x, y]) => ({ left: `${(x / map.w) * 100}%`, top: `${(y / map.h) * 100}%` })
  return (
    <div className={map.className}>
      <dl aria-hidden="true" className="peri-mono mx-auto grid w-fit grid-cols-[auto_auto] gap-x-4 gap-y-1 text-[12px] lg:w-full lg:max-w-[900px] lg:grid-cols-3 lg:text-[13px]" style={{ color: C.muted }}>
        <div className="contents lg:flex lg:justify-center lg:gap-3"><dt>{flight.route}</dt><dd style={{ color: C.ice }}>{trip.from.code} → {trip.to.code}</dd></div>
        <div className="contents lg:flex lg:justify-center lg:gap-3"><dt>{flight.distance}</dt><dd style={{ color: C.ice }}><span ref={km} className="lg:inline-block lg:min-w-[5ch] lg:text-right">0</span> / {grouped(trip.km, thousands)} km</dd></div>
        <div className="contents lg:flex lg:justify-center lg:gap-3"><dt>{flight.state}</dt><dd ref={state} className="min-w-[19ch] lg:min-w-0" style={{ color: C.gold }}>{flight.waiting}</dd></div>
      </dl>
      <div ref={wrap} className="relative mt-8 sm:mt-12" style={{ '--p': 0 }}>
        <Landmark map={map} at={map.from} pic={PYRAMID} />
        <Landmark map={map} at={map.to} pic={TORONTO} />
        <svg viewBox={box} role="img" aria-label={flight.mapLabel.replace('{km}', grouped(trip.km, thousands))} className="relative block w-full">
          <MapLabel x={map.from[0]} label={map.label} place={trip.from} />
          <MapLabel x={map.to[0]} label={map.label} place={trip.to} />
          {/* the whole route, dotted */}
          <path ref={route} d={map.route} fill="none" stroke={C.cyan} strokeOpacity=".5" strokeWidth="2" strokeDasharray="2 10" strokeLinecap="round" />
        </svg>
        {/* the gold route up to where Peri is, with a soft glow drawn as a wider stroke */}
        <svg ref={trail} aria-hidden="true" viewBox={box} className="absolute inset-0 h-full w-full overflow-visible">
          <path d={map.route} fill="none" stroke={C.gold} strokeOpacity=".2" strokeWidth="9" strokeLinecap="round" />
          <path d={map.route} fill="none" stroke={C.gold} strokeWidth="3" strokeLinecap="round" />
        </svg>
        {[map.start, map.end].map((at, i) => (
          <span key={i} aria-hidden="true" className="absolute size-[10px] -translate-x-1/2 -translate-y-1/2" style={pct(at)}>
            <span className="peri-ping absolute -inset-[3px] rounded-full border-2 motion-reduce:hidden" style={{ borderColor: i ? C.gold : C.cyan }} />
            <span className={`absolute inset-0 rounded-full ${i ? 'peri-landed' : ''}`} style={{ background: i ? C.gold : C.cyan }} />
          </span>
        ))}
        <img data-peri ref={plane} src={periVolando} alt="" aria-hidden="true" className="absolute left-0 top-0 h-auto max-w-none" style={{ width: `${(map.plane / map.w) * 100}%`, transformOrigin: '50% 60%', willChange: 'transform' }} />
      </div>
    </div>
  )
}

// The boarding pass: the only paper on the page. The left part has the route
// and the itinerary (school and jobs); the stub on the right, the passenger.
function BoardingPass() {
  const { pass, route, thousands } = useCopy()
  const paper = '#f4efe4'
  const notch = 'absolute size-7 rounded-full'
  return (
    <article aria-label={pass.label} className="relative mx-auto mt-6 grid max-w-[1020px] overflow-hidden rounded-[18px] shadow-[0_30px_80px_-30px_rgba(0,0,0,.9)] md:grid-cols-[minmax(0,1fr)_250px]" style={{ background: paper, color: C.ink }}>
      <div className="relative">
        <img src={periPlanos} alt="" aria-hidden="true" className="pointer-events-none absolute -right-6 bottom-0 h-[85%] opacity-[.07] invert" />
        <div className="flex items-center justify-between gap-4 px-6 py-3 text-white" style={{ background: C.red }}>
          <span className="peri-mono text-[12px]">{pass.title}</span>
          <span className="peri-mono text-[13px]">{pass.flight}</span>
        </div>
        <div className="relative px-6 pb-7 pt-5 sm:px-8">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="peri-mono text-[12px] opacity-75">{pass.from}</p>
              <p className="peri-display text-[clamp(44px,7vw,64px)] font-bold leading-none">{route.from.code}</p>
              <p className="text-[15px] font-semibold leading-5">{route.from.city}</p>
            </div>
            <svg aria-hidden="true" viewBox="0 0 160 30" className="mb-6 w-[28%] max-w-[180px]">
              <path d="M2 15 H150" stroke={C.ink} strokeWidth="2" strokeDasharray="4 5" />
              <path d="M140 7 L158 15 L140 23 L144 15 Z" fill={C.red} />
            </svg>
            <div className="text-right">
              <p className="peri-mono text-[12px] opacity-75">{pass.to}</p>
              <p className="peri-display text-[clamp(44px,7vw,64px)] font-bold leading-none">{route.to.code}</p>
              <p className="text-[15px] font-semibold leading-5">{route.to.city}</p>
            </div>
          </div>
          <p className="peri-mono mt-6 border-t-2 border-dashed pt-4 text-[13px]" style={{ borderColor: `${C.ink}33`, color: C.redInk }}>{pass.itinerary}</p>
          <ol className="mt-3 grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {pass.log.map((e, i) => (
              <li key={e.where + e.when} className="flex gap-3">
                <span className="peri-display grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-bold text-white" style={{ background: C.ink }}>{i + 1}</span>
                <div>
                  <p className="peri-mono text-[12px]" style={{ color: C.redInk }}>{e.when} · {e.place}</p>
                  <h3 className="peri-display mt-0.5 text-[17px] font-bold uppercase leading-tight">{e.where}</h3>
                  <p className="mt-1 text-[15px] leading-6 opacity-85">{e.what}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* the stub, torn off along the dashed line */}
      <div className="relative border-t-2 border-dashed px-6 py-6 md:border-l-2 md:border-t-0" style={{ borderColor: `${C.ink}40` }}>
        <span aria-hidden="true" className={`${notch} -left-3.5 -top-3.5 md:hidden`} style={{ background: C.void }} />
        <span aria-hidden="true" className={`${notch} -right-3.5 -top-3.5 md:hidden`} style={{ background: C.void }} />
        <span aria-hidden="true" className={`${notch} -left-3.5 -top-3.5 hidden md:block`} style={{ background: C.void }} />
        <span aria-hidden="true" className={`${notch} -bottom-3.5 -left-3.5 hidden md:block`} style={{ background: C.void }} />
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 md:grid-cols-1">
          {[...pass.stub, [pass.distance, `${grouped(route.km, thousands)} km`], pass.travelClass].map(([k, v]) => (
            <div key={k}>
              <dt className="peri-mono text-[12px] opacity-75">{k}</dt>
              <dd className="font-bold leading-5">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 flex items-end justify-between gap-3">
          <div aria-hidden="true" className="h-12 flex-1" style={{ background: `repeating-linear-gradient(90deg, ${C.ink} 0 2px, transparent 2px 4px, ${C.ink} 4px 7px, transparent 7px 9px, ${C.ink} 9px 10px, transparent 10px 13px)` }} />
          {/* a holographic seal */}
          <span aria-hidden="true" className="peri-display grid size-14 shrink-0 place-items-center rounded-full text-[12px] font-bold text-white" style={{ background: 'conic-gradient(from 30deg, #5fd8ff, #b99cf0, #ff8fb8, #ffb627, #8ef0c4, #5fd8ff)', boxShadow: 'inset 0 0 0 3px rgba(255,255,255,.6)', textShadow: '0 1px 2px rgba(0,0,0,.4)' }}>Mk-π</span>
        </div>
      </div>
    </article>
  )
}

// ---------- Inside the ship ----------
//
// After the jet takes off you go aboard: the ship seen from above, nose at the
// top. Its hull frames four rooms; a corridor runs down the left side and Peri
// walks along it while you scroll. Each room has its own floor, walls and a door
// onto the corridor.

const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
// A honeycomb of pointy-top hexagons with side 32 (width 55.4, period 96).
const HEX_TILE = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="55.43" height="96" viewBox="0 0 55.43 96"><path d="M27.71 0 L55.43 16 V48 L27.71 64 L0 48 V16 Z M27.71 64 V96" fill="none" stroke="#5fd8ff" stroke-opacity=".045" stroke-width="2"/></svg>')
const FLOORS = {
  carpet: { backgroundColor: '#070c17', backgroundImage: 'repeating-linear-gradient(45deg, rgba(95,216,255,.03) 0 2px, transparent 2px 9px)' },
  hex: { backgroundColor: '#070c17', backgroundImage: HEX_TILE, backgroundSize: '55.43px 96px' },
  mesh: { backgroundColor: '#080c16', backgroundImage: 'repeating-linear-gradient(45deg, rgba(255,255,255,.03) 0 1px, transparent 1px 18px), repeating-linear-gradient(-45deg, rgba(255,255,255,.03) 0 1px, transparent 1px 18px)' },
  grate: { backgroundColor: '#070b14', backgroundImage: 'repeating-linear-gradient(0deg, rgba(95,216,255,.03) 0 1px, transparent 1px 16px), repeating-linear-gradient(90deg, rgba(95,216,255,.03) 0 1px, transparent 1px 16px)' },
}

// One room of the ship, seen from above: walls round it, its own floor and the
// door onto the corridor in its left wall.
function Room({ ref, id, hud, labelledBy, floor, children }) {
  return (
    <section ref={ref} id={id} data-hud={hud} aria-labelledby={labelledBy} className="peri-room relative" style={FLOORS[floor]}>
      <span aria-hidden="true" className="peri-hatch" />
      <div className="relative px-4 py-11 sm:px-10 lg:px-14">{children}</div>
    </section>
  )
}

// The corridor down the left side. Peri walks along it, staying in view, and
// only takes steps while the page is scrolling.
function Corridor() {
  const walker = useRef(null)
  useEffect(() => {
    if (prefersStill()) return undefined
    let timer = 0
    const step = () => {
      walker.current?.classList.add('is-walking')
      window.clearTimeout(timer)
      timer = window.setTimeout(() => walker.current?.classList.remove('is-walking'), 160)
    }
    window.addEventListener('scroll', step, { passive: true })
    return () => {
      window.removeEventListener('scroll', step)
      window.clearTimeout(timer)
    }
  }, [])
  return (
    <div aria-hidden="true" className="peri-corridor relative">
      <div className="sticky top-[44vh] flex justify-center pt-6">
        <div ref={walker} className="peri-walker relative">
          <span className="absolute -bottom-1 left-1/2 h-2 w-[80%] -translate-x-1/2 rounded-[50%] bg-black/50 blur-[2px]" />
          <img data-peri src={periArmadura} alt="" className="relative h-[40px] w-auto max-w-none sm:h-[72px]" />
        </div>
      </div>
    </div>
  )
}

// The dashboard under the windshield, seen from above: little screens,
// rows of buttons, two sticks and some sliders. Decoration only.
function Console() {
  const buttons = [C.red, C.gold, C.cyan, '#8ef0c4', C.cyan, C.red, C.gold, '#8ef0c4', C.gold, C.cyan, C.red, C.cyan]
  return (
    <div aria-hidden="true" className="relative mx-auto -mt-2 flex h-[70px] max-w-[94%] items-center justify-between gap-4 rounded-b-[30px] rounded-t-[8px] border-2 px-4 opacity-80 sm:h-[84px] sm:px-8" style={{ background: 'linear-gradient(#111827, #0a101b)', borderColor: '#1a2333' }}>
      <svg viewBox="0 0 90 46" className="h-[38px] shrink-0 rounded-[6px] sm:h-[50px]" style={{ background: '#06101f', border: `1px solid ${C.cyan}55` }}>
        <path d="M4 30 L14 22 L22 28 L32 12 L42 24 L52 18 L62 26 L72 10 L86 20" fill="none" stroke={C.cyan} strokeWidth="2" />
      </svg>
      <div className="hidden grid-cols-6 gap-1.5 sm:grid">
        {buttons.map((b, i) => <span key={i} className="size-3.5 rounded-[4px]" style={{ background: b, boxShadow: `0 0 6px ${b}99`, opacity: i % 3 ? 0.85 : 1 }} />)}
      </div>
      <div className="flex gap-4">
        {[0, 1].map((i) => <span key={i} className="grid size-9 place-items-center rounded-full border-[3px] sm:size-12" style={{ borderColor: '#3a4457', background: '#0c121c' }}><span className="size-3.5 rounded-full sm:size-5" style={{ background: i ? C.red : C.gold }} /></span>)}
      </div>
      <div className="hidden gap-3 md:flex">
        {[0.3, 0.7, 0.5].map((v, i) => <span key={i} className="relative h-12 w-1.5 rounded-full" style={{ background: '#0c121c' }}><span className="absolute left-1/2 h-2.5 w-5 -translate-x-1/2 rounded-sm" style={{ top: `${v * 100}%`, background: '#8a96ab' }} /></span>)}
      </div>
      <span className="relative size-[38px] shrink-0 overflow-hidden rounded-full sm:size-[52px]" style={{ background: '#06101f', border: `1px solid ${C.cyan}66` }}>
        <span className="absolute inset-0 rounded-full motion-safe:animate-[peri-spin_3s_linear_infinite]" style={{ background: `conic-gradient(from 0deg, ${C.cyan}88, transparent 25%)` }} />
        <span className="absolute left-[60%] top-[30%] size-1.5 rounded-full" style={{ background: C.gold }} />
      </span>
    </div>
  )
}

// The bridge, in the nose: the flight route shows on the windshield, with the
// dashboard below and the boarding pass left on top of it.
function Cockpit() {
  const { flight, route, thousands } = useCopy()
  return (
    <section id="bitacora" data-hud="flight" aria-labelledby="bitacora-titulo" className="peri-bridge relative px-3 pb-12 pt-4 sm:px-10 sm:pt-6" style={FLOORS.carpet}>
      <span aria-hidden="true" className="peri-hatch-h" />
      <div className="peri-windshield relative px-1 pb-2 sm:px-10">
        <div aria-hidden="true" className="absolute inset-0 rounded-[inherit] opacity-25" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,.85) 1px, transparent 1.6px), radial-gradient(rgba(169,236,255,.6) 1px, transparent 1.6px)', backgroundSize: '80px 80px, 130px 130px', backgroundPosition: '0 0, 40px 60px' }} />
        <div aria-hidden="true" className="absolute inset-0 rounded-[inherit]" style={{ background: 'linear-gradient(115deg, transparent 28%, rgba(255,255,255,.05) 36%, transparent 44%)' }} />
        <div className="relative">
          <SectionHead id="bitacora-titulo" kicker={flight.kicker} title={flight.title} center room>
            {flight.text.replace('{km}', grouped(route.km, thousands))}
          </SectionHead>
          <div className="mt-8">
            <RouteMap map={MAPS.wide} />
            <RouteMap map={MAPS.tall} />
          </div>
        </div>
      </div>
      <Console />
      <div className="relative z-10 -rotate-1 sm:px-6"><BoardingPass /></div>
    </section>
  )
}

// The reactor: Peri's π, still and upright, with two thin rings turning round
// it and a glow that breathes over its core. Each is a layer of its own, so
// nothing is repainted.
function Reactor({ className = '' }) {
  const layer = 'absolute inset-0 h-full w-full'
  return (
    <div aria-hidden="true" className={`relative aspect-square ${className}`}>
      <div className={`${layer} rounded-full`} style={{ background: 'radial-gradient(closest-side, rgba(34,211,238,.28) 60%, transparent)' }} />
      <svg viewBox="0 0 240 240" fill="none" stroke={C.cyan} className={`${layer} motion-safe:animate-[peri-spin_60s_linear_infinite]`}>
        <circle cx="120" cy="120" r="117" strokeOpacity=".55" strokeDasharray="60 14 6 14" />
      </svg>
      <svg viewBox="0 0 240 240" fill="none" stroke={C.cyan} className={`${layer} motion-safe:animate-[peri-spin_40s_linear_infinite_reverse]`}>
        <circle cx="120" cy="120" r="109" strokeOpacity=".35" strokeDasharray="2 7" />
      </svg>
      <img src={reactorPi} alt="" loading="lazy" className="absolute inset-[7%] h-[86%] w-[86%]" />
      <div className="absolute inset-[24%] rounded-full opacity-40 motion-safe:animate-[peri-core_3.6s_ease-in-out_infinite]" style={{ background: 'radial-gradient(closest-side, rgba(165,243,252,.55), rgba(34,211,238,.25) 45%, transparent)' }} />
    </div>
  )
}

function EngineRoom() {
  const { engine } = useCopy()
  return (
    <Room id="maquinas" hud="engine" labelledBy="maquinas-titulo" floor="grate">
      <SectionHead id="maquinas-titulo" kicker={engine.kicker} title={engine.title} room>
        {engine.text}
      </SectionHead>
      <div className="mt-9 grid items-center gap-9 xl:grid-cols-[290px_minmax(0,1fr)] xl:gap-10">
        <div className="text-center">
          <Reactor className="mx-auto w-full max-w-[290px]" />
          <p className="peri-mono mt-4 text-[13px]" style={{ color: C.cyan }}>{keepPi(engine.reactor)} · <span style={{ color: C.gold }}>{engine.stable}</span></p>
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          {engine.modules.map((m) => (
            <div key={m.name} className="peri-panel p-5">
              <h3 className="peri-mono text-[13px]" style={{ color: C.gold }}>{m.name}</h3>
              <ul className="mt-4 flex flex-wrap gap-2">
                {m.items.map((item) => <li key={item} className={PILL} style={PILL_STYLE}>{item}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-9 border-t pt-6" style={{ borderColor: 'rgba(95,216,255,.13)' }}>
        <h3 className="peri-mono text-[13px]" style={{ color: C.muted }}>{engine.manual}</h3>
        <ul className="mt-4 flex flex-wrap gap-2">
          {engine.concepts.map((c) => <li key={c} className={PILL} style={{ ...PILL_STYLE, borderColor: 'rgba(255,182,39,.28)' }}>{c}</li>)}
        </ul>
      </div>
    </Room>
  )
}

// The two engines under the tail, firing.
function Thrusters() {
  return (
    <div aria-hidden="true" className="mx-auto flex w-[56%] max-w-[560px] justify-between">
      {[0, 1].map((i) => (
        <div key={i} className="flex w-[34%] flex-col items-center">
          <div className="h-6 w-full sm:h-9" style={{ background: 'linear-gradient(#3a4457, #1a2030)', clipPath: 'polygon(0 0, 100% 0, 86% 100%, 14% 100%)' }} />
          <div className="h-20 w-[70%] origin-top sm:h-28 motion-safe:animate-[peri-thrust_.16s_steps(2)_infinite]" style={{ background: `radial-gradient(ellipse 50% 100% at 50% 0%, #f2fdff, ${C.cyan} 38%, transparent 72%)` }} />
        </div>
      ))}
    </div>
  )
}

function Ship() {
  const { aboard } = useCopy()
  return (
    <div className="relative px-2 sm:px-6">
      <p className="peri-mono text-center text-[12px]" style={{ color: C.gold }}>// {aboard}</p>
      <div className="relative mx-auto mt-6 max-w-[1240px]">
        <div className="peri-hull">
          <Cockpit />
          <div className="grid grid-cols-[32px_minmax(0,1fr)] sm:grid-cols-[72px_minmax(0,1fr)]">
            <Corridor />
            <div className="min-w-0">
              <Training />
              <Cargo />
              <EngineRoom />
            </div>
          </div>
        </div>
      </div>
      <Thrusters />
    </div>
  )
}

function Album() {
  const { album } = useCopy()
  return (
    <section id="archivos" data-hud="album" aria-labelledby="archivos-titulo" className="mx-auto max-w-[1180px] px-5 sm:px-8">
      <SectionHead id="archivos-titulo" kicker={album.kicker} title={album.title} center />
      <div className="mx-auto mt-9 grid max-w-[340px] gap-6 sm:max-w-[1000px] sm:grid-cols-3">
        {album.photos.map((a) => (
          <figure key={a.caption}>
            <div className="peri-panel aspect-[4/5] overflow-hidden">
              <img src={a.src} alt={a.alt} loading="lazy" className="h-full w-full object-cover" style={{ objectPosition: a.pos }} />
            </div>
            <figcaption className="peri-mono mt-2.5 text-[13px] leading-5" style={{ color: C.ice }}>{a.caption}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}

function Sky() {
  const { sky } = useCopy()
  return (
    <footer data-hud="sky" className="relative mt-16 overflow-hidden" style={{ background: 'linear-gradient(transparent, #0a1538 45%, #1b1652)' }}>
      <div aria-hidden="true" className="absolute inset-0 opacity-70" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,.9) 1px, transparent 1.6px), radial-gradient(rgba(169,236,255,.7) 1px, transparent 1.6px), radial-gradient(rgba(255,214,140,.6) 1.2px, transparent 2px)', backgroundSize: '90px 90px, 140px 140px, 230px 230px', backgroundPosition: '0 0, 45px 70px, 120px 30px', maskImage: 'linear-gradient(transparent, black 35%)', WebkitMaskImage: 'linear-gradient(transparent, black 35%)' }} />
      {/* the edge of the planet */}
      <div aria-hidden="true" className="absolute left-1/2 aspect-square w-[max(180%,1400px)] -translate-x-1/2 rounded-full" style={{ top: 'calc(100% - 120px)', background: '#070d22', boxShadow: `0 0 0 2px ${C.cyan}66, 0 -12px 90px 10px ${C.cyan}40` }} />
      <div className="relative mx-auto grid max-w-[1180px] items-center gap-10 px-5 pb-32 pt-20 sm:px-8 md:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <Kicker color={C.gold}>{sky.kicker}</Kicker>
          <p className="peri-display peri-glow mt-3 text-[clamp(44px,7vw,84px)] font-bold uppercase leading-[.9]" style={{ color: C.ice }}>{sky.title[0]}<br />{sky.title[1]}</p>
          <p className="mt-5 max-w-[460px] text-[17px] leading-7" style={{ color: C.text }}>{sky.text}</p>
          <nav aria-label={sky.linksLabel} className="mt-8 flex flex-wrap gap-3">
            {sky.links.map((l) => {
              const style = l.primary ? BTN_GOLD : BTN_LINE
              if (l.href) return <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className={BTN} style={style}>{l.label}<OutArrow /></a>
              return <Link key={l.to} to={l.to} className={BTN} style={style}>{l.label}</Link>
            })}
          </nav>
        </div>
        <img data-peri src={periVolando} alt="" loading="lazy" className="mx-auto w-[180px] drop-shadow-[0_0_30px_rgba(95,216,255,.35)] motion-safe:animate-[peri-float_5s_ease-in-out_infinite] md:w-[260px]" />
      </div>
      <p className="peri-mono relative pb-6 text-center text-[12px] md:pb-14" style={{ color: `${C.cyan}bb` }}>PERI·OS v4.0 · TeacherPeri</p>
    </footer>
  )
}

// Back to the top: Peri takes off. While another Peri is on screen the button
// shows an arrow instead, so there are never two; on the first screen, where
// it would do nothing, it hides.
function BackToTop() {
  const { backToTop } = useCopy()
  const [launch, setLaunch] = useState(false)
  const [away, setAway] = useState(false)
  const [periNearby, setPeriNearby] = useState(true)
  const measure = useCallback(() => setAway(window.scrollY > window.innerHeight * 0.6), [])
  useOnScroll(measure)
  useEffect(() => {
    const seen = new Set()
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) seen.add(e.target)
        else seen.delete(e.target)
      }
      setPeriNearby(seen.size > 0)
    })
    document.querySelectorAll('.peri-page [data-peri]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
  const go = (e) => {
    if (prefersStill()) return
    e.preventDefault()
    setLaunch(true)
    window.setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 300)
    window.setTimeout(() => setLaunch(false), 1500)
  }
  const flying = launch ? '-translate-y-[70vh] opacity-0' : 'group-hover:-translate-y-1'
  return (
    <a href="#arriba" onClick={go} className={`group fixed bottom-4 right-4 z-40 grid size-12 place-items-center rounded-full border transition-opacity duration-300 md:bottom-14 md:right-6 ${away || launch ? '' : 'invisible opacity-0'}`} style={{ borderColor: 'rgba(95,216,255,.4)', background: 'rgba(4,7,15,.92)' }}>
      {periNearby
        ? <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke={C.ice} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="size-5"><path d="M12 19 V5 M5.5 11.5 L12 5 L18.5 11.5" /></svg>
        : <img src={periVolando} alt="" className={`h-10 w-auto -rotate-[38deg] transition-[transform,opacity] duration-700 ${flying}`} />}
      <span className="sr-only">{backToTop}</span>
    </a>
  )
}

// ---------- Page ----------

export default function EliasRecruiterPage() {
  const [lang, switchTo] = useLang()
  const copy = copyFor(lang)
  usePageMeta({ ...copy.meta, fullTitle: true })
  return (
    <CopyContext value={copy}>
    <div id="arriba" className="peri-page relative min-h-screen overflow-x-clip" style={{ fontFamily: BODY, backgroundColor: C.void, backgroundImage: `linear-gradient(${C.cyan}09 1px, transparent 1px), linear-gradient(90deg, ${C.cyan}09 1px, transparent 1px)`, backgroundSize: '56px 56px', color: C.text }}>
      <link rel="stylesheet" precedence="default" href={FONTS} />
      <style>{`
        @keyframes peri-float { 0%, 100% { transform: translateY(0) } 50% { transform: translateY(-12px) } }
        @keyframes peri-bob { 0%, 100% { translate: 0 0 } 50% { translate: 0 -10px } }
        @keyframes peri-spin { to { transform: rotate(360deg) } }
        @keyframes peri-caret { 50% { opacity: 0 } }
        @keyframes peri-pulse { 0%, 100% { opacity: 1 } 50% { opacity: .3 } }
        @keyframes peri-soft { 0%, 100% { opacity: .9 } 50% { opacity: .45 } }
        @keyframes peri-core { 0%, 100% { opacity: .15 } 50% { opacity: .75 } }
        @keyframes peri-flicker { 0%, 100% { transform: scaleX(1) } 50% { transform: scaleX(.86) } }
        @keyframes peri-flow { 0% { transform: translateY(0); opacity: 0 } 15%, 80% { opacity: 1 } 100% { transform: translateY(52px); opacity: 0 } }
        @keyframes peri-glitch { 0%, 90%, 100% { opacity: 1 } 91% { opacity: .45 } 92% { opacity: 1 } 94% { opacity: .65 } 95% { opacity: 1 } }

        html:has(.peri-page) { scroll-behavior: smooth; background: ${C.void} }
        .peri-more > summary::-webkit-details-marker { display: none }
        .peri-page ::selection { background: ${C.cyan}; color: ${C.void} }
        .peri-display { font-family: 'Chakra Petch', 'Inter', sans-serif }
        .peri-mono { font-family: ${MONO}; letter-spacing: .06em; text-transform: uppercase }
        .peri-glow { text-shadow: 0 0 12px rgba(34, 211, 238, .3) }
        .peri-hazard { background: repeating-linear-gradient(-45deg, ${C.gold} 0 12px, ${C.ink} 12px 24px) }
        .peri-panel {
          position: relative; border-radius: 10px;
          background: rgba(7, 11, 20, .85); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px);
          border: 1px solid rgba(6, 182, 212, .15);
        }
        /* the hover state, faded in over the card so only opacity animates */
        .peri-panel::after {
          content: ''; position: absolute; inset: -1px; border-radius: inherit; pointer-events: none;
          border: 1px solid rgba(6, 182, 212, .4); background: rgba(95, 216, 255, .03);
          opacity: 0; transition: opacity .25s ease-out;
        }
        @media (hover: hover) { .peri-panel:hover::after { opacity: 1 } }
        .peri-page :focus-visible { outline: 2px solid ${C.gold}; outline-offset: 3px }

        /* Training: lines that draw themselves, points and penguins that light up once on screen. */
        @keyframes peri-draw { to { stroke-dashoffset: 0 } }
        @keyframes peri-pop { from { opacity: 0; transform: scale(.5) } to { opacity: 1; transform: none } }
        @keyframes peri-ping { 0% { transform: scale(.6); opacity: .9 } 100% { transform: scale(2.6); opacity: 0 } }
        .peri-draw { stroke-dasharray: 1; stroke-dashoffset: 1 }
        .is-on .peri-draw { animation: peri-draw 1.4s ease-out forwards; animation-delay: var(--dl, 0s) }
        .peri-pop { opacity: 0; transform-box: fill-box; transform-origin: center }
        .is-on .peri-pop { animation: peri-pop .5s ease-out forwards; animation-delay: var(--dl, 0s) }
        .peri-cadet { opacity: .14; transition: opacity .3s ease-out; transition-delay: calc(var(--sd, 0s) + var(--i) * 12ms) }
        .is-on .peri-cadet { opacity: 1 }

        /* Flight log */
        .peri-landed { opacity: clamp(.25, calc((var(--p, 0) - .95) * 20), 1) }
        .peri-ping { transform-box: fill-box; transform-origin: center; animation: peri-ping 2.2s ease-out infinite }

        /* Inside the ship: hull, rooms, doors, the corridor and Peri walking. */
        @keyframes peri-walk { 0%, 100% { transform: translateY(0) rotate(-5deg) } 50% { transform: translateY(-5px) rotate(5deg) } }
        @keyframes peri-thrust { 0%, 100% { transform: scaleY(1) } 50% { transform: scaleY(.84) } }
        .peri-hull {
          position: relative; background: #060a13;
          border: 4px solid #161e2c; border-radius: 50% 50% 28px 28px / 120px 120px 28px 28px;
          box-shadow: 0 40px 120px -50px rgba(95,216,255,.3);
        }
        .peri-windshield {
          border: 3px solid #161e2c; padding-top: 64px;
          border-radius: 50% 50% 18px 18px / 112px 112px 18px 18px;
          background: radial-gradient(ellipse at 50% 0%, #0b1833, #050a16 70%);
        }
        .peri-bridge { border-bottom: 3px solid #161e2c; border-radius: 50% 50% 0 0 / 116px 116px 0 0 }
        .peri-room { border: 3px solid #161e2c; margin-top: -3px }
        .peri-corridor { border-bottom-left-radius: 24px; background: linear-gradient(rgba(95,216,255,.16), rgba(95,216,255,.16)) 50% 0 / 1px 100% no-repeat }
        #maquinas { border-bottom-right-radius: 24px }
        @media (min-width: 640px) {
          .peri-hull { border-width: 6px; border-radius: 50% 50% 48px 48px / 240px 240px 48px 48px }
          .peri-windshield { border-width: 4px; padding-top: 104px; border-radius: 50% 50% 22px 22px / 218px 218px 22px 22px }
          .peri-bridge { border-radius: 50% 50% 0 0 / 234px 234px 0 0 }
          .peri-corridor { border-bottom-left-radius: 42px }
          #maquinas { border-bottom-right-radius: 42px }
        }
        /* doors: a gap in the wall with gold jambs */
        .peri-hatch { position: absolute; left: -3px; top: 64px; width: 3px; height: 96px; background: #060a13; z-index: 2 }
        .peri-hatch::before, .peri-hatch::after { content: ''; position: absolute; left: -4px; width: 11px; height: 3px; border-radius: 2px; background: ${C.gold} }
        .peri-hatch::before { top: -3px }
        .peri-hatch::after { bottom: -3px }
        .peri-hatch-h { position: absolute; bottom: -3px; left: 4px; width: 24px; height: 3px; background: #060a13; z-index: 2 }
        .peri-hatch-h::before, .peri-hatch-h::after { content: ''; position: absolute; top: -4px; width: 3px; height: 11px; border-radius: 2px; background: ${C.gold} }
        .peri-hatch-h::before { left: -3px }
        .peri-hatch-h::after { right: -3px }
        @media (min-width: 640px) { .peri-hatch-h { left: 12px; width: 48px } }
        .peri-walker img { transform-origin: 50% 92% }
        .peri-walker.is-walking img { animation: peri-walk .42s ease-in-out infinite }

        /* Assembly: the armour is built over its blueprint from the feet up. */
        .peri-rig { --h: 40svh; height: var(--h); width: calc(var(--h) * .4933) }
        @media (min-width: 768px) { .peri-rig { --h: min(66svh, 600px, 62vw) } }
        .peri-assembly { --a: clamp(0, calc((var(--p) - .06) / .78), 1); --done: clamp(0, calc((var(--p) - .86) * 12), 1) }
        .peri-assembly .peri-armour { clip-path: inset(calc((1 - var(--a)) * 100%) -20% 0 -20%) }
        .peri-assembly .peri-blueprint { opacity: calc(1 - var(--done) * .9) }
        .peri-assembly .peri-head { transform: translateY(calc((1 - var(--a)) * 100%)); opacity: calc((1 - var(--done)) * clamp(0, calc(var(--a) * 40), 1)) }
        .peri-sys-ok { opacity: clamp(0, calc((var(--a) - var(--t)) * 60), 1) }
        .peri-sys-wait { opacity: calc(1 - clamp(0, calc((var(--a) - var(--t)) * 60), 1)) }
        .peri-ready { opacity: var(--done); scale: calc(1.2 - var(--done) * .2) }

        /* Hangar: the jet is built from tail to nose, the door opens, it takes off. */
        .peri-hangar {
          --b: clamp(0, calc(var(--p) / ${BUILT}), 1);
          --door: clamp(0, calc((var(--p) - ${BUILT}) * 20), 1);
          --f: clamp(0, calc((var(--p) - .64) * 2.85), 1);
        }
        .peri-jet { transform: translate(calc(var(--f) * 105vw), calc(var(--f) * -46vh)) rotate(calc(var(--f) * -9deg)); will-change: transform }
        .peri-jet-done { clip-path: inset(0 calc((1 - var(--b)) * 100%) 0 0) }
        .peri-jet-scan { transform: translateX(calc(var(--b) * 100%)); opacity: calc(clamp(0, calc(var(--b) * 30), 1) - clamp(0, calc((var(--p) - ${BUILT}) * 60), 1)) }
        .peri-flame { background: radial-gradient(ellipse 100% 50% at 100% 50%, #f4fdff 0 18%, ${C.cyan} 42%, transparent 72%) }
        .peri-flame-on { transform-origin: 100% 50%; scale: calc(.4 + var(--f) * 1.1) 1; opacity: var(--door) }
        .peri-door { transform: translateY(calc(var(--door) * -100%)) }
        .peri-escort { opacity: clamp(0, calc((var(--p) - .65) * 10), 1); transform: translate(calc(var(--f) * 105vw), calc(var(--f) * -58vh)) }
        .peri-s1 { opacity: calc(1 - clamp(0, calc((var(--p) - .56) * 400), 1)) }
        .peri-s2 { opacity: calc(clamp(0, calc((var(--p) - .56) * 400), 1) - clamp(0, calc((var(--p) - .64) * 400), 1)) }
        .peri-s3 { opacity: clamp(0, calc((var(--p) - .64) * 400), 1) }
        .peri-s23 { opacity: clamp(0, calc((var(--p) - .56) * 400), 1) }

        @media (prefers-reduced-motion: reduce) {
          html:has(.peri-page) { scroll-behavior: auto }
          .peri-page *, .peri-page *::before, .peri-page *::after { animation: none !important; transition: none !important }
          .peri-stage-wrap { height: auto }
          .peri-stage { position: relative; height: auto; min-height: 100svh; padding-block: 64px }
          .peri-hangar .peri-stage { padding-block: 0 }
          .peri-draw { stroke-dashoffset: 0 }
          .peri-pop, .peri-cadet { opacity: 1 }
        }
      `}</style>

      <Hud />
      <QuickAccess lang={lang} onSwitch={switchTo} />
      <Hero />
      <Conduit to="now" />
      <main>
        <Now />
        <Conduit to="assembly" />
        <Assembly />
        <Conduit to="file" />
        <Dossier />
        <Conduit to="missions" />
        <Missions />
        <Conduit to="hangar" />
        <Hangar />
        <Conduit to="ship" />
        <Ship />
        <Conduit to="album" />
        <Album />
      </main>
      <Sky />
      <BackToTop />
    </div>
    </CopyContext>
  )
}
