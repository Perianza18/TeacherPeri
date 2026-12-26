import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { usePageMeta } from '../../hooks/usePageMeta'
import { copyFor, LANGS } from './eliasRecruiterV3Content'
import periArmadura from '../../assets/equipo/peri-armadura.webp'
import periVolando from '../../assets/equipo/peri-volando.webp'
import periTrazos from '../../assets/equipo/peri-trazos.webp'
import jetWhole from '../../assets/equipo/peri-jet-v3.webp'
import jetPlan from '../../assets/equipo/peri-jet-v3-planos.webp'
import jetParts from '../../assets/equipo/peri-jet-v3-piezas.webp'
import jetLoose from '../../assets/equipo/peri-jet-v3-sueltas.webp'
import PARTS from '../../assets/equipo/peri-jet-v3-piezas.json'
import piramide from '../../assets/equipo/tgz-pyramid.webp'
import skyline from '../../assets/equipo/yyz-skyline.webp'
import reactor from '../../assets/equipo/reactor-v3.webp'

// Version 3 of Elías's portfolio page, at /equipo/elias/recruiter/v3: a proposal
// with another layout, to compare with EliasRecruiterPage.jsx (at
// /equipo/elias/recruiter). Once he picks one, delete the other. Neither is in
// the navbar, the sitemap or any link on the site.
// Everything on it lives in this file, its words (Spanish and English, side by
// side) in eliasRecruiterV3Content.js and its pictures in src/assets/equipo/.
//
// The language comes from ?lang=es or ?lang=en, then the visitor's last choice,
// then the browser.
//
// Six sections with one title each. The first screen loads them: Peri's armour
// is built from its blueprint as you scroll, and each section becomes a link
// when it is ready. «Estudios» is the hangar: the jet is built part by part, the
// boarding pass (his two schools) comes up, and the jet leaves through the
// window for the flight from Chiapas to Toronto.
//
// Pictures: peri-trazos.webp is peri-armadura.webp in light-blue lines, fitted
// to it so one can be built over the other. peri-jet-v3-planos.webp is the jet's
// blueprint. The jet's parts come twice, laid out the same way in two pictures:
// «sueltas» are whole parts with their own outline and thickness, for the pile
// and the air; «piezas» are the same parts exactly as they show on the jet, for
// when they are in place. peri-jet-v3-piezas.json says where each goes: [x, y,
// width, height] in those pictures, then [x, y] on the jet, in building order.
// Redo them all if the jet's drawing changes.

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

function Title({ id, children, className = '' }) {
  return <h2 id={id} className={`peri-display peri-glow text-balance text-[clamp(38px,6.4vw,76px)] font-bold uppercase leading-[.95] ${className}`} style={{ color: C.ice }}>{children}</h2>
}

// A section with its title, named in copy.sections.
function Section({ id, children, className = '' }) {
  const { sections } = useCopy()
  return (
    <section id={id} data-hud={id} aria-labelledby={`${id}-titulo`} className={`mx-auto max-w-[1180px] px-5 pt-28 sm:px-8 md:pt-36 ${className}`}>
      <Title id={`${id}-titulo`}>{sections.find(([key]) => key === id)[1]}</Title>
      {children}
    </section>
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
  const { hero, sections } = useCopy()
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
      <span className="flex items-center gap-2.5"><span className="size-2 rounded-full" style={{ background: C.gold }} />{sections.find(([key]) => key === where)?.[1] ?? hero.home}</span>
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

// How much of the armour is built at `p` of the first screen's scroll; the CSS
// has the same formula (--a). Section i is ready once READY[i] of it is built.
const built = (p) => clamp01((p - 0.04) / 0.8)
const READY = [0.14, 0.3, 0.46, 0.62, 0.78, 0.94]

// The first screen: the armour is built over its blueprint as you scroll, and
// the page's sections load with it. A section is a link only once it is ready.
function Hero() {
  const { hero, sections } = useCopy()
  const ref = useRef(null)
  const pct = useRef(null)
  const [ready, setReady] = useState(0)
  const onChange = useCallback((p) => {
    const a = built(p)
    if (pct.current) pct.current.textContent = String(Math.round(a * 100)).padStart(3, '0')
    setReady(READY.filter((at) => a >= at).length)
  }, [])
  useStageProgress(ref, 1, onChange)
  return (
    <header ref={ref} data-hud="hero" className="peri-hero peri-stage-wrap relative h-[290vh]" style={{ '--p': 0 }}>
      <div className="peri-stage sticky top-0 flex h-[100svh] items-center overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(ellipse 50% 60% at 70% 50%, ${C.cyan}14, transparent 70%)` }} />
        <div className="absolute inset-x-0 top-0 mx-auto flex max-w-[1180px] px-5 pt-4 sm:px-8">
          <Link to="/" className="peri-display mt-[8px] inline-flex min-h-11 items-center text-[19px] font-bold" style={{ color: C.ice }}>TeacherPeri</Link>
        </div>
        <div className="relative mx-auto grid w-full max-w-[1180px] items-center gap-3 px-5 pt-16 sm:px-8 md:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)] md:gap-14 md:pt-8">
          <div>
            <h1 className="peri-display peri-glow text-[clamp(64px,min(12vw,21svh),160px)] font-bold uppercase leading-[.95] tracking-[-.01em]" style={{ color: C.ice }}>Elías</h1>
            <p aria-hidden="true" className="peri-mono mt-1 flex items-baseline gap-4 text-[13px] md:mt-4 md:text-[15px]" style={{ color: C.muted }}>{hero.armour} <span className="font-bold tracking-normal" style={{ color: C.ice }}><span ref={pct} className="text-[26px] md:text-[38px]">000</span>%</span></p>
            <nav aria-label={hero.navLabel} className="mt-1 md:mt-3">
              <ul>
                {sections.map(([id, name], i) => {
                  const on = i < ready
                  return (
                    <li key={id} className="border-b" style={{ borderColor: 'rgba(95,216,255,.15)' }}>
                      <a href={on ? `#${id}` : undefined} aria-disabled={!on || undefined} className={`peri-mono group flex min-h-11 items-center justify-between gap-4 text-[13px] transition-colors duration-200 md:text-[15px] ${on ? 'hover:bg-[#5fd8ff14]' : 'cursor-default'}`} style={{ color: on ? C.ice : C.muted }}>
                        <span className={`font-bold transition-transform duration-200 ${on ? 'group-hover:translate-x-2' : ''}`}>{name}</span>
                        {on
                          ? <span className="flex items-center gap-2"><span style={{ color: C.gold }}>✓</span>{hero.ready}</span>
                          : <span>{hero.waiting}</span>}
                      </a>
                    </li>
                  )
                })}
              </ul>
            </nav>
          </div>
          <div className="peri-rig relative mx-auto">
            <Reticle className="absolute left-1/2 top-1/2 w-[190%] max-w-none -translate-x-1/2 -translate-y-1/2 opacity-45" />
            <Platform className="absolute -bottom-[6%] left-1/2 h-[14%] w-[130%] -translate-x-1/2" />
            <img src={periTrazos} alt="" className="peri-blueprint absolute inset-0 h-full w-full" />
            <img data-peri src={periArmadura} alt={hero.periAlt} className="peri-armour absolute inset-0 h-full w-full" />
            <div aria-hidden="true" className="peri-head absolute inset-0">
              <span className="absolute -inset-x-[18%] top-0 h-[3px]" style={{ background: `linear-gradient(90deg, transparent, ${C.gold}, #fff, ${C.gold}, transparent)`, boxShadow: `0 0 18px 4px ${C.gold}66` }} />
            </div>
          </div>
        </div>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke={C.cyan} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="peri-cue absolute bottom-11 left-1/2 hidden size-7 md:[@media(min-height:700px)]:block motion-safe:animate-[peri-nudge_1.8s_ease-in-out_infinite]"><path d="M5 9 L12 16 L19 9" /></svg>
      </div>
    </header>
  )
}

function About() {
  const { about } = useCopy()
  return (
    <Section id="sobre-mi">
      <div className="mt-10 grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <div className="peri-panel p-6">
          <div className="flex items-center gap-4">
            <div className="size-20 shrink-0 overflow-hidden" style={{ clipPath: 'polygon(25% 3%, 75% 3%, 100% 50%, 75% 97%, 25% 97%, 0 50%)', background: '#0b2238' }}>
              <img data-peri src={periTrazos} alt="" loading="lazy" className="max-w-none" style={{ height: '290%', marginLeft: '-46%', marginTop: '-2%' }} />
            </div>
            <p className="peri-display text-[24px] font-bold uppercase leading-[1.1]" style={{ color: C.ice }}>{about.name}</p>
          </div>
          <dl className="mt-6 grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-2.5 text-[15px]">
            {about.facts.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="peri-mono pt-0.5 text-[13px]" style={{ color: C.muted }}>{k}</dt>
                <dd className="font-semibold" style={{ color: C.ice }}>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="peri-panel flex flex-col justify-center gap-5 p-6 text-[16px] leading-7 sm:p-8 sm:text-[17px] sm:leading-8">
          {about.bio.map((text) => <p key={text}>{text}</p>)}
        </div>
      </div>
      <h3 className="peri-mono mt-12 text-[17px] font-bold leading-6 sm:text-[20px]" style={{ color: C.gold }}><span aria-hidden="true">// </span>{about.honoursTitle}</h3>
      <ul className="mt-5 grid gap-3 sm:auto-rows-fr sm:grid-cols-2 lg:grid-cols-4">
        {about.honours.map(([kind, text]) => (
          <li key={text} className="flex items-center gap-3 rounded-[10px] border p-4 text-[15px] leading-6" style={{ borderColor: kind === 'gold' ? 'rgba(255,182,39,.3)' : 'rgba(95,216,255,.4)', background: 'rgba(7,11,20,.85)' }}>
            <MedalHex kind={kind} className="h-6 w-6" />{text}
          </li>
        ))}
      </ul>
    </Section>
  )
}

// The olympiads on the left, with a hexagon per medal; the one you pick opens
// on the right. All of them share the same cell, so the page never jumps.
function Olympiads() {
  const { olympiads } = useCopy()
  const [picked, setPicked] = useState(0)
  return (
    <Section id="olimpiadas">
      <div className="mt-10 grid gap-5 lg:grid-cols-[400px_minmax(0,1fr)]">
        <ul className="grid grid-cols-2 content-start gap-2 lg:grid-cols-1">
          {olympiads.map((o, i) => (
            <li key={o.title}>
              <button type="button" aria-pressed={i === picked} aria-controls="olimpiada" onClick={() => setPicked(i)} className="flex min-h-14 w-full cursor-pointer flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-[10px] border px-4 py-2 text-left transition-colors duration-200 hover:border-[#5fd8ff88]" style={i === picked ? { borderColor: C.gold, background: 'rgba(255,182,39,.09)' } : { borderColor: 'rgba(95,216,255,.18)', background: 'rgba(7,11,20,.85)' }}>
                <span className="peri-display text-[19px] font-bold uppercase sm:text-[22px]" style={{ color: i === picked ? C.gold : C.ice }}>{o.title}</span>
                <span className="flex gap-1">{o.medals.map(([kind, text]) => <MedalHex key={text} kind={kind} className="size-[15px] sm:size-5" />)}</span>
              </button>
            </li>
          ))}
        </ul>
        <div id="olimpiada" className="peri-panel grid p-6 sm:p-8">
          {olympiads.map((o, i) => (
            <div key={o.title} className={`[grid-area:1/1] transition-opacity duration-300 ${i === picked ? '' : 'invisible opacity-0'}`}>
              <h3 className="peri-display text-balance text-[24px] font-bold leading-tight sm:text-[28px]" style={{ color: C.ice }}>{o.full}</h3>
              {o.about && <p className="mt-3 text-[16px] leading-7">{o.about}</p>}
              <ul className="mt-5 flex flex-col gap-2">
                {o.medals.map(([kind, text]) => (
                  <li key={text} className="flex items-center gap-3 rounded-md px-3 py-2 text-[15px] leading-6 sm:text-[16px]" style={{ background: 'rgba(95,216,255,.05)' }}>
                    <MedalHex kind={kind} />{text}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </Section>
  )
}

// ---------- Studies: the hangar, the jet and the flight ----------

// When each thing happens, as fractions of the hangar's scroll. The CSS below
// uses `door` and `pass` too.
const SHOW = {
  build: [0.02, 0.44],
  door: [0.44, 0.52],
  pass: [0.65, 0.72],
  // from the floor to the middle of the window, getting smaller as it goes away
  toWindow: [0.52, 0.76],
  // through it and out of sight, always behind the frame
  through: [0.76, 0.95],
}
const HANGAR = 620 // height of the hangar's scroll, in vh: more is slower
const LAMPS = [8, 22, 36, 50, 64, 78, 92]
const within = (p, [from, to]) => clamp01((p - from) / (to - from))
const smooth = (t) => t * t * (3 - 2 * t)
const mix = (a, b, t) => a + (b - a) * t
// Fixed «random» numbers from 0 to 1, so the parts always lie in the same pile.
const chance = (i, salt) => { const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453; return v - Math.floor(v) }
const AIR = 0.26 // how much of the build one part spends in the air
const JET = { w: 1600, h: 467 } // size of the picture the parts were cut from

const loaded = (img) => img?.complete && img.naturalWidth > 0

// Draws the hangar's moment `p` on the canvas. `spot` is where the jet stands
// and `hole` the inside of the window, both as { x, y, w, h } in the stage.
function drawJet(canvas, { whole, plan, parts, loose, peri }, spot, hole, p) {
  const w = canvas.clientWidth
  const h = canvas.clientHeight
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
  }
  const g = canvas.getContext('2d')
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.globalAlpha = 1
  g.clearRect(0, 0, w, h)
  const k = spot.w / JET.w
  const b = within(p, SHOW.build)

  if (b < 1) {
    if (loaded(plan)) g.drawImage(plan, spot.x, spot.y, spot.w, spot.h)
    if (!loaded(parts) || !loaded(loose)) return
    const inPlace = ([sx, sy, pw, ph, x, y]) => g.drawImage(parts, sx, sy, pw, ph, spot.x + x * k, spot.y + y * k, pw * k, ph * k)
    const when = (i) => clamp01((b - (i / PARTS.length) * (1 - AIR)) / AIR)
    PARTS.forEach((part, i) => { if (when(i) >= 1) inPlace(part) })
    PARTS.forEach((part, i) => {
      const t = when(i)
      if (t >= 1) return
      const [sx, sy, pw, ph, x, y] = part
      // Lifts off the floor, crosses over and settles down into place.
      const go = smooth(clamp01(t / 0.9))
      const endX = spot.x + (x + pw / 2) * k
      const endY = spot.y + (y + ph / 2) * k
      const cx = mix(w * (0.05 + 0.9 * chance(i, 1)), endX, go)
      const cy = mix(h * (0.82 + 0.11 * chance(i, 2)), endY, go) - Math.sin(Math.PI * go) * h * (0.07 + 0.1 * chance(i, 3))
      const turn = (chance(i, 4) - 0.5) * 1.5 * (1 - smooth(clamp01(t / 0.75)))
      g.save()
      g.translate(cx, cy)
      g.rotate(turn)
      g.drawImage(loose, sx, sy, pw, ph, (-pw / 2) * k, (-ph / 2) * k, pw * k, ph * k)
      g.restore()
      if (t > 0.9) {
        g.globalAlpha = (t - 0.9) / 0.1
        inPlace(part)
        g.globalAlpha = 1
      }
    })
    return
  }

  if (!loaded(whole)) return
  const a = smooth(within(p, SHOW.toWindow))
  const o = within(p, SHOW.through)
  if (o >= 1) return
  // The middle of the window, where the jet already fits inside it.
  const small = Math.min((hole.w * 0.66) / spot.w, (hole.h * 0.5) / spot.h)
  const start = [spot.x + spot.w / 2, spot.y + spot.h / 2]
  const mid = [hole.x + hole.w * 0.47, hole.y + hole.h * 0.48]
  const out = [hole.x + hole.w + spot.w * small * 0.4, hole.y + hole.h * 0.2]
  const away = o * o * 0.5 + o * 0.5
  const cx = o ? mix(mid[0], out[0], away) : mix(start[0], mid[0], a)
  const cy = o ? mix(mid[1], out[1], away) : mix(start[1], mid[1], a) - Math.sin(Math.PI * a) * h * 0.03
  const size = o ? mix(small, small * 0.6, away) : mix(1, small, a)
  g.save()
  if (o) {
    g.beginPath()
    g.rect(hole.x, hole.y, hole.w, hole.h)
    g.clip()
  }
  g.translate(cx, cy)
  g.rotate(-0.14 * a)
  g.scale(size * k, size * k)
  const flame = within(p, [SHOW.door[0], SHOW.toWindow[0] + 0.06])
  if (flame) {
    const long = JET.w * 0.24 * (0.4 + 0.6 * flame)
    g.save()
    g.translate(-JET.w * 0.488, JET.h * 0.1)
    g.scale(1, 0.22)
    const light = g.createRadialGradient(0, 0, 0, 0, 0, long)
    light.addColorStop(0, '#f4fdff')
    light.addColorStop(0.3, '#a9ecff')
    light.addColorStop(0.55, 'rgba(95,216,255,.65)')
    light.addColorStop(1, 'rgba(95,216,255,0)')
    g.globalAlpha = flame
    g.fillStyle = light
    g.fillRect(-long, -long, long, long * 2)
    g.restore()
  }
  g.drawImage(whole, -JET.w / 2, -JET.h / 2, JET.w, JET.h)
  if (loaded(peri) && a > 0) {
    // Peri flies beside the tail.
    const ph = JET.h * 0.62
    g.globalAlpha = clamp01(a * 4)
    g.drawImage(peri, -JET.w * 0.44, JET.h * 0.34, (ph * peri.naturalWidth) / peri.naturalHeight, ph)
  }
  g.restore()
}

function Hangar() {
  const { sections, studies } = useCopy()
  const ref = useRef(null)
  const canvas = useRef(null)
  const spot = useRef(null)
  const hole = useRef(null)
  const pictures = useRef({})
  const scene = useRef({ now: null, goal: 0, frame: 0 })
  // The scene follows the scroll with a little delay, so it glides even with a
  // mouse wheel that jumps.
  const play = useCallback(() => {
    const s = scene.current
    const tick = () => {
      s.frame = 0
      if (!canvas.current || !spot.current || !hole.current || s.now === null) return
      const gap = s.goal - s.now
      s.now = Math.abs(gap) < 0.0006 ? s.goal : s.now + gap * 0.14
      const box = (el, edge = 0) => ({ x: el.offsetLeft + edge, y: el.offsetTop + edge, w: el.offsetWidth - edge * 2, h: el.offsetHeight - edge * 2 })
      drawJet(canvas.current, pictures.current, box(spot.current), box(hole.current, 6), s.now)
      ref.current.style.setProperty('--s', s.now.toFixed(4))
      if (s.now !== s.goal) s.frame = requestAnimationFrame(tick)
    }
    if (!s.frame) s.frame = requestAnimationFrame(tick)
  }, [])
  const onChange = useCallback((p) => {
    const s = scene.current
    s.goal = p
    if (s.now === null) s.now = p
    play()
  }, [play])
  // With reduced motion: the jet in the window and the pass beside it.
  useStageProgress(ref, SHOW.through[0], onChange)
  useEffect(() => {
    const s = scene.current
    play()
    return () => { cancelAnimationFrame(s.frame); s.frame = 0 }
  }, [play])
  const picture = (name) => (el) => { pictures.current[name] = el }
  return (
    <section ref={ref} id="hangar" data-hud="estudios" aria-labelledby="estudios-titulo" className="peri-hangar peri-stage-wrap relative mt-28 md:mt-36" style={{ '--h': `${HANGAR}vh`, '--p': 0, '--s': 0 }}>
      {/* links to «Estudios» land here, once the boarding pass is up; the jet is
          built on the way */}
      <span id="estudios" className="peri-landing absolute left-0" style={{ top: `${SHOW.toWindow[1] * (HANGAR - 100)}vh` }} />
      <div className="peri-stage sticky top-0 h-[100svh] overflow-hidden" style={{ background: 'linear-gradient(#070a12, #0b0f19 60%, #0e1320)' }}>
        {/* ceiling lamps */}
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[60%]">
          {LAMPS.map((x, i) => (
            <div key={x} className={`absolute top-[4%] -translate-x-1/2 ${i % 2 ? 'hidden sm:block' : ''}`} style={{ left: `${x}%` }}>
              <div className="h-1.5 w-14 rounded-full" style={{ background: '#ffe3b0', boxShadow: '0 0 24px 6px rgba(255,182,39,.45)' }} />
              <div className="absolute left-1/2 top-1 h-[42vh] w-[22vw] -translate-x-1/2" style={{ background: 'linear-gradient(rgba(255,196,90,.10), transparent)', clipPath: 'polygon(45% 0, 55% 0, 100% 100%, 0 100%)' }} />
            </div>
          ))}
        </div>
        {/* the window, with its shutter */}
        <div ref={hole} aria-hidden="true" className="absolute left-[7%] top-[21%] h-[29%] w-[86%] overflow-hidden rounded-lg border-[6px] md:left-[55%] md:top-[14%] md:h-[54%] md:w-[41%]" style={{ borderColor: '#2f3849', boxShadow: '0 0 0 1px #0a0e17, 0 0 50px rgba(95,216,255,.1)' }}>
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

        {/* where the jet is built: only its box is used, the canvas draws it */}
        <div ref={spot} className="invisible absolute left-[5%] top-[55%] aspect-[1600/467] w-[90vw] md:left-[14%] md:top-[56%] md:w-[min(900px,66vw,108svh)]" />
        <canvas data-peri ref={canvas} role="img" aria-label={studies.jetAlt} className="pointer-events-none absolute inset-0 h-full w-full" />
        {[['plan', jetPlan], ['loose', jetLoose], ['parts', jetParts], ['whole', jetWhole], ['peri', periVolando]].map(([name, src]) => (
          <img key={name} ref={picture(name)} src={src} alt="" onLoad={play} className="pointer-events-none absolute left-0 top-0 size-px opacity-0" />
        ))}

        <div className="pointer-events-none absolute inset-0 mx-auto flex max-w-[1180px] flex-col px-5 pb-6 pt-[8vh] sm:px-8 md:pb-14">
          <Title id="estudios-titulo">{sections.find(([key]) => key === 'estudios')[1]}</Title>
          <div className="peri-pass mt-auto md:my-auto md:w-[49%] md:max-w-[540px]"><BoardingPass /></div>
        </div>
      </div>
    </section>
  )
}

// The boarding pass: the only paper on the page, with his two schools.
function BoardingPass() {
  const { route, studies } = useCopy()
  return (
    <article aria-label={studies.pass} className="pointer-events-auto overflow-hidden rounded-[16px] shadow-[0_30px_80px_-20px_rgba(0,0,0,.9)] md:-rotate-1" style={{ background: '#f4efe4', color: C.ink }}>
      <p className="peri-mono flex flex-wrap justify-between gap-x-4 px-5 py-2.5 text-[13px] font-bold text-white sm:px-6" style={{ background: C.red }}><span>{studies.pass}</span><span className="hidden sm:inline">{studies.passenger}</span></p>
      <div className="flex items-center justify-between gap-3 px-5 pt-3 sm:px-6 sm:pt-4">
        <p className="peri-display text-[clamp(30px,4.4vw,52px)] font-bold leading-none">{route.from.code}</p>
        <svg aria-hidden="true" viewBox="0 0 160 30" className="w-[34%] max-w-[180px]">
          <path d="M2 15 H150" stroke={C.ink} strokeWidth="2" strokeDasharray="4 5" />
          <path d="M140 7 L158 15 L140 23 L144 15 Z" fill={C.red} />
        </svg>
        <p className="peri-display text-[clamp(30px,4.4vw,52px)] font-bold leading-none">{route.to.code}</p>
      </div>
      <ol className="mx-5 mt-3 grid gap-3 border-t-2 border-dashed pb-4 pt-3 sm:mx-6 sm:mt-4 sm:gap-4 sm:pb-6 sm:pt-4" style={{ borderColor: `${C.ink}33` }}>
        {studies.log.map((e) => (
          <li key={e.where}>
            <p className="peri-mono text-[12px]" style={{ color: C.redInk }}>{e.when} · {e.place}</p>
            <h3 className="peri-display mt-0.5 text-[16px] font-bold uppercase leading-tight sm:text-[18px]">{e.where}</h3>
            <p className="mt-1 text-[14px] leading-5 opacity-85 sm:text-[15px] sm:leading-6">{e.what}</p>
          </li>
        ))}
      </ol>
    </article>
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
  const { route: trip } = useCopy()
  const wrap = useRef(null)
  const route = useRef(null)
  const trail = useRef(null)
  const plane = useRef(null)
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
  }, [map.w])
  usePassProgress(wrap, onChange)
  const box = `0 0 ${map.w} ${map.h}`
  const pct = ([x, y]) => ({ left: `${(x / map.w) * 100}%`, top: `${(y / map.h) * 100}%` })
  return (
    <div className={map.className}>
      <div ref={wrap} className="relative" style={{ '--p': 0 }}>
        <Landmark map={map} at={map.from} pic={PYRAMID} />
        <Landmark map={map} at={map.to} pic={TORONTO} />
        <svg viewBox={box} role="img" aria-label={trip.label} className="relative block w-full">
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

const PATCH_ICONS = {
  home: <><path d="M5 24 L24 7 L43 24" /><path d="M10 21 V42 H38 V21" /><path d="M20 42 V30 H28 V42" stroke={C.gold} /></>,
  sun: <><circle cx="24" cy="24" r="9" stroke={C.gold} /><path d="M24 4 V9 M24 39 V44 M4 24 H9 M39 24 H44 M10 10 L13.5 13.5 M34.5 34.5 L38 38 M38 10 L34.5 13.5 M13.5 34.5 L10 38" /></>,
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

// The jobs as a line of badges, newest first: when, what and where, and what it
// was about.
function Jobs() {
  const { jobs } = useCopy()
  return (
    <Section id="experiencia">
      <ol className="relative mt-10">
        <span aria-hidden="true" className="absolute bottom-10 left-[25px] top-6 w-px md:left-[219px]" style={{ background: `linear-gradient(${C.gold}, ${C.cyan}66 30%, ${C.cyan}22)` }} />
        {jobs.map((j) => (
          <li key={j.title} className="relative grid grid-cols-[52px_minmax(0,1fr)] gap-x-5 pb-10 last:pb-0 md:grid-cols-[170px_58px_minmax(0,1fr)] md:gap-x-5 lg:grid-cols-[170px_58px_minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-x-5">
            <p className="peri-mono col-start-2 row-start-1 text-[13px] md:col-start-1 md:pt-5 md:text-right" style={{ color: C.gold }}>{j.when}</p>
            <div className="col-start-1 row-span-3 row-start-1 md:col-start-2 md:row-span-2" style={{ background: 'none' }}><Patch icon={j.icon} className="w-[52px] md:w-[58px]" /></div>
            <div className="col-start-2 md:col-start-3 md:row-start-1 md:pt-3">
              <h3 className="peri-display text-[21px] font-bold uppercase leading-tight" style={{ color: C.ice }}>{j.title}</h3>
              <p className="mt-1 text-pretty text-[15px] leading-6" style={{ color: C.cyan }}>{j.where}</p>
            </div>
            <p className="col-start-2 mt-2 text-pretty text-[16px] leading-7 md:col-start-3 lg:col-start-4 lg:row-start-1 lg:mt-0 lg:pl-6 lg:pt-3">{j.text}</p>
          </li>
        ))}
      </ol>
    </Section>
  )
}

function ProjectText({ p }) {
  return (
    <>
      <h3 className="peri-display text-[26px] font-bold uppercase leading-tight sm:text-[30px]" style={{ color: C.ice }}>{p.name}</h3>
      {p.tag && <p className="mt-1 text-[14px]" style={{ color: C.gold }}>{p.tag}</p>}
      <p className="mt-3 text-pretty leading-7">{p.what}</p>
      <ul className="mt-5 flex flex-wrap gap-2">
        {p.stack.map((item) => <li key={item} className={PILL} style={PILL_STYLE}>{item}</li>)}
      </ul>
      {p.link && <a href={p.link.href} target="_blank" rel="noreferrer" className={`${BTN} mt-6 self-start`} style={p.link.primary ? BTN_GOLD : BTN_LINE}>{p.link.label}<OutArrow /></a>}
    </>
  )
}

// The projects with a picture take a whole row each, picture and text swapping
// sides; the rest share the last row.
function Projects() {
  const { projects } = useCopy()
  return (
    <Section id="proyectos">
      <ul className="mt-10 grid gap-6 lg:grid-cols-2">
        {projects.map((p, i) => (p.image
          ? (
            <li key={p.name} className="peri-panel grid items-center gap-6 p-5 sm:p-7 lg:col-span-2 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-10">
              <img src={p.image.src} alt={p.image.alt} loading="lazy" className={`aspect-[1200/630] w-full rounded-lg object-cover object-top ${i % 2 ? 'lg:order-2' : ''}`} />
              <div className="flex flex-col">
                <ProjectText p={p} />
              </div>
            </li>
          )
          : (
            <li key={p.name} className="peri-panel flex flex-col p-5 sm:p-7">
              <div className="mb-6 overflow-hidden rounded-lg border" style={{ borderColor: 'rgba(95,216,255,.15)' }}><ProjectVisual p={p} /></div>
              <ProjectText p={p} />
            </li>
          )))}
      </ul>
    </Section>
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
    </figure>
  )
}

// A quarter of the reactor's ring. The picture is 100 units wide; q: 0 top left,
// 1 top right, 2 bottom left, 3 bottom right.
const RING = [25.5, 42]
function quarter(q) {
  const [sx, sy] = [q % 2 ? 1 : -1, q > 1 ? 1 : -1]
  const at = (r, deg) => `${(50 + sx * r * Math.cos((deg * Math.PI) / 180)).toFixed(2)} ${(50 + sy * r * Math.sin((deg * Math.PI) / 180)).toFixed(2)}`
  const [r, R] = RING
  const turn = sx * sy > 0 ? 1 : 0
  return `M${at(R, 2)} A${R} ${R} 0 0 ${turn} ${at(R, 88)} L${at(r, 87)} A${r} ${r} 0 0 ${1 - turn} ${at(r, 3)} Z`
}

function TechBox({ q, part, on, onPick }) {
  return (
    <div className={`flex flex-col overflow-hidden rounded-[10px] border transition-colors duration-300 ${q > 1 ? 'xl:flex-col-reverse' : ''}`} style={{ borderColor: on ? C.gold : 'rgba(95,216,255,.3)', background: 'rgba(7,11,20,.9)' }}>
      <h3>
        <button type="button" aria-expanded={on} aria-controls={`tecnologia-${q}`} onClick={onPick} className="peri-display flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 px-5 text-left text-[18px] font-bold uppercase leading-tight hover:bg-[#5fd8ff14]" style={{ color: on ? C.gold : C.ice }}>
          {part.name}
          <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-4 shrink-0"><path d="M2 8 H14" /><path d="M8 2 V14" className={`origin-center transition-transform duration-300 ${on ? 'scale-y-0' : ''}`} /></svg>
        </button>
      </h3>
      <div id={`tecnologia-${q}`} inert={!on} className="grid transition-[grid-template-rows,opacity] duration-300 ease-out" style={{ gridTemplateRows: on ? '1fr' : '0fr', opacity: on ? 1 : 0 }}>
        <div className="min-h-0 overflow-hidden">
          <ul className={`flex flex-wrap gap-1.5 px-5 pb-5 ${q > 1 ? 'xl:pb-1 xl:pt-4' : ''}`}>
            {part.items.map((item) => <li key={item} className={PILL} style={PILL_STYLE}>{item}</li>)}
          </ul>
        </div>
      </div>
    </div>
  )
}

// The reactor runs on four parts. Pick one, on the reactor or by its name, and
// its box opens with what is inside. On wide screens a wire joins each name to
// its quarter; the lower boxes open upwards, so the names never move.
function Tech() {
  const { tech } = useCopy()
  const [open, setOpen] = useState(0)
  const pick = (q) => setOpen((now) => (now === q ? null : q))
  return (
    <Section id="tecnologias">
      <div className="mt-10 grid gap-3 xl:grid-cols-[minmax(0,1fr)_440px_minmax(0,1fr)] xl:gap-x-12">
        <div className="relative mx-auto mb-5 aspect-square w-full max-w-[380px] xl:col-start-2 xl:row-start-1 xl:mb-0 xl:max-w-none">
          <div aria-hidden="true" className="absolute inset-0 rounded-full" style={{ background: 'radial-gradient(closest-side, rgba(34,211,238,.3) 60%, transparent)' }} />
          <img src={reactor} alt="" loading="lazy" className="absolute inset-0 h-full w-full" />
          <div aria-hidden="true" className="absolute inset-[34%] rounded-full motion-safe:animate-[peri-core_3.6s_ease-in-out_infinite]" style={{ background: 'radial-gradient(closest-side, rgba(220,250,255,.7), rgba(34,211,238,.3) 55%, transparent)' }} />
          <svg aria-hidden="true" viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible">
            {tech.map((m, q) => {
              const on = q === open
              const [sx, sy] = [q % 2 ? 1 : -1, q > 1 ? 1 : -1]
              const X = (d) => 50 + sx * d
              return (
                <g key={m.name}>
                  <path d={`M${X(29.7)} ${50 + sy * 29.7} L${X(43.5)} ${50 + sy * 43.5} H${X(62)}`} fill="none" stroke={on ? C.gold : C.cyan} strokeOpacity={on ? 1 : 0.45} strokeWidth=".45" className="hidden xl:block" />
                  <path d={quarter(q)} onClick={() => pick(q)} className="cursor-pointer transition-[fill,stroke] duration-300 hover:fill-[rgba(95,216,255,.2)]" fill={on ? 'rgba(255,214,120,.22)' : open === null ? 'rgba(4,7,15,.01)' : 'rgba(4,7,15,.5)'} stroke={on ? C.gold : 'transparent'} strokeWidth=".9" strokeLinejoin="round" style={on ? { filter: `drop-shadow(0 0 2px ${C.gold})` } : undefined} />
                </g>
              )
            })}
          </svg>
        </div>
        {/* two columns of two; each has room for one open box, so nothing moves */}
        {[[0, 2], [1, 3]].map((column) => (
          <div key={column[0]} className={`flex flex-col justify-between gap-3 xl:row-start-1 ${column[0] ? 'xl:col-start-3' : 'xl:col-start-1'}`}>
            {column.map((q) => <TechBox key={q} q={q} part={tech[q]} on={q === open} onPick={() => pick(q)} />)}
          </div>
        ))}
      </div>
    </Section>
  )
}

function Photos() {
  const { photos, photosLabel } = useCopy()
  return (
    <section aria-label={photosLabel} className="mx-auto max-w-[1180px] px-5 pt-28 sm:px-8 md:pt-36">
      <div className="mx-auto grid max-w-[340px] gap-6 sm:max-w-none sm:grid-cols-3">
        {photos.map((a) => (
          <figure key={a.caption}>
            <div className="peri-panel aspect-[4/5] overflow-hidden">
              <img src={a.src} alt={a.alt} loading="lazy" className="h-full w-full object-cover" style={{ objectPosition: a.pos }} />
            </div>
            <figcaption className="mt-2.5 text-[15px] leading-6" style={{ color: C.text }}>{a.caption}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}

function Sky() {
  const { end } = useCopy()
  return (
    <footer className="relative mt-16 overflow-hidden" style={{ background: 'linear-gradient(transparent, #0a1538 45%, #1b1652)' }}>
      <div aria-hidden="true" className="absolute inset-0 opacity-70" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,.9) 1px, transparent 1.6px), radial-gradient(rgba(169,236,255,.7) 1px, transparent 1.6px), radial-gradient(rgba(255,214,140,.6) 1.2px, transparent 2px)', backgroundSize: '90px 90px, 140px 140px, 230px 230px', backgroundPosition: '0 0, 45px 70px, 120px 30px', maskImage: 'linear-gradient(transparent, black 35%)', WebkitMaskImage: 'linear-gradient(transparent, black 35%)' }} />
      {/* the edge of the planet */}
      <div aria-hidden="true" className="absolute left-1/2 aspect-square w-[max(180%,1400px)] -translate-x-1/2 rounded-full" style={{ top: 'calc(100% - 120px)', background: '#070d22', boxShadow: `0 0 0 2px ${C.cyan}66, 0 -12px 90px 10px ${C.cyan}40` }} />
      <div className="relative mx-auto grid max-w-[1180px] items-center gap-10 px-5 pb-32 pt-20 sm:px-8 md:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <p className="peri-display peri-glow text-balance text-[clamp(40px,6.4vw,76px)] font-bold uppercase leading-[.95]" style={{ color: C.ice }}>{end.title}</p>
          <p className="mt-5 max-w-[460px] text-[17px] leading-7" style={{ color: C.text }}>{end.text}</p>
          <nav aria-label={end.linksLabel} className="mt-8 flex flex-wrap gap-3">
            {end.links.map((l) => {
              const style = l.primary ? BTN_GOLD : BTN_LINE
              if (l.href) return <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className={BTN} style={style}>{l.label}<OutArrow /></a>
              return <Link key={l.to} to={l.to} className={BTN} style={style}>{l.label}</Link>
            })}
          </nav>
        </div>
        <img data-peri src={periVolando} alt="" loading="lazy" className="mx-auto w-[180px] drop-shadow-[0_0_30px_rgba(95,216,255,.35)] motion-safe:animate-[peri-float_5s_ease-in-out_infinite] md:w-[260px]" />
      </div>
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

export default function EliasRecruiterV3Page() {
  const [lang, switchTo] = useLang()
  const copy = copyFor(lang)
  usePageMeta({ ...copy.meta, fullTitle: true })
  return (
    <CopyContext value={copy}>
    <div id="arriba" className="peri-page relative min-h-screen overflow-x-clip" style={{ fontFamily: BODY, backgroundColor: C.void, backgroundImage: `linear-gradient(${C.cyan}09 1px, transparent 1px), linear-gradient(90deg, ${C.cyan}09 1px, transparent 1px)`, backgroundSize: '56px 56px', color: C.text }}>
      <link rel="stylesheet" precedence="default" href={FONTS} />
      <style>{`
        @keyframes peri-float { 0%, 100% { transform: translateY(0) } 50% { transform: translateY(-12px) } }
        @keyframes peri-spin { to { transform: rotate(360deg) } }
        @keyframes peri-core { 0%, 100% { opacity: .15 } 50% { opacity: .75 } }
        @keyframes peri-nudge { 0%, 100% { transform: translate(-50%, 0) } 50% { transform: translate(-50%, 8px) } }
        @keyframes peri-ping { 0% { transform: scale(.6); opacity: .9 } 100% { transform: scale(2.6); opacity: 0 } }

        html:has(.peri-page) { scroll-behavior: smooth; background: ${C.void} }
        .peri-page ::selection { background: ${C.cyan}; color: ${C.void} }
        .peri-page :focus-visible { outline: 2px solid ${C.gold}; outline-offset: 3px }
        .peri-page section[id]:not(.peri-stage-wrap) { scroll-margin-top: -64px }
        .peri-display { font-family: 'Chakra Petch', 'Inter', sans-serif }
        .peri-mono { font-family: ${MONO}; letter-spacing: .06em; text-transform: uppercase }
        .peri-glow { text-shadow: 0 0 2px rgba(220,248,255,.7), 0 0 14px rgba(95,216,255,.6), 0 0 38px rgba(34,211,238,.55) }
        .peri-hazard { background: repeating-linear-gradient(-45deg, ${C.gold} 0 12px, ${C.ink} 12px 24px) }
        .peri-panel { position: relative; border-radius: 10px; background: rgba(7, 11, 20, .85); border: 1px solid rgba(6, 182, 212, .2) }

        /* The first screen: the armour is built over its blueprint from the feet up. */
        .peri-rig { --h: 34svh; height: var(--h); width: calc(var(--h) * .4933) }
        @media (min-width: 768px) { .peri-rig { --h: min(70svh, 640px, 62vw) } }
        .peri-hero { --a: clamp(0, calc((var(--p) - .04) / .8), 1); --done: clamp(0, calc((var(--p) - .85) * 12), 1) }
        .peri-armour { clip-path: inset(calc((1 - var(--a)) * 100%) -20% 0 -20%) }
        .peri-blueprint { opacity: calc(1 - var(--done) * .9) }
        .peri-head { transform: translateY(calc((1 - var(--a)) * 100%)); opacity: calc((1 - var(--done)) * clamp(0, calc(var(--a) * 40), 1)) }
        .peri-cue { opacity: calc(1 - clamp(0, calc(var(--p) * 12), 1)) }

        /* The hangar: --s is the scene's moment (see SHOW). */
        .peri-door { transform: translateY(calc(clamp(0, calc((var(--s) - ${SHOW.door[0]}) / ${SHOW.door[1] - SHOW.door[0]}), 1) * -100%)) }
        .peri-pass {
          --in: clamp(0, calc((var(--s) - ${SHOW.pass[0]}) / ${SHOW.pass[1] - SHOW.pass[0]}), 1);
          opacity: var(--in); transform: translateX(calc((1 - var(--in)) * -40px));
        }
        .peri-hangar { height: var(--h) }
        .peri-landed { opacity: clamp(.25, calc((var(--p, 0) - .95) * 20), 1) }
        .peri-ping { transform-box: fill-box; transform-origin: center; animation: peri-ping 2.2s ease-out infinite }

        @media (prefers-reduced-motion: reduce) {
          html:has(.peri-page) { scroll-behavior: auto }
          .peri-page *, .peri-page *::before, .peri-page *::after { animation: none !important; transition: none !important }
          .peri-stage-wrap { height: auto }
          .peri-landing { top: 0 !important }
          .peri-stage { position: relative; min-height: 100svh }
        }
      `}</style>

      <Hud />
      <QuickAccess lang={lang} onSwitch={switchTo} />
      <Hero />
      <main>
        <About />
        <Olympiads />
        <Hangar />
        <div className="mx-auto max-w-[1080px] px-5 pt-16 sm:px-8">
          <RouteMap map={MAPS.wide} />
          <RouteMap map={MAPS.tall} />
        </div>
        <Jobs />
        <Projects />
        <Tech />
        <Photos />
      </main>
      <Sky />
      <BackToTop />
    </div>
    </CopyContext>
  )
}
