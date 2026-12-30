import { useEffect, useState } from 'react'
import { PATH_TEMAS } from '../../shared/pathTemas'
import AreaTile from '../components/training/filters/AreaTile'
import { MAIN_AREAS } from '../components/training/filters/areaTree'
import { Link, useSearchParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import PageHero from '../components/PageHero'
import { Mark } from '../components/decor/Decor'
import { SkeletonGrid } from '../components/Skeleton'
import RandomMascot from '../components/decor/RandomMascot'
import Mascot from '../components/decor/Mascot'
import RouteGraph from '../components/decor/RouteGraph'
import { apiFetch } from '../lib/api'
import { rutaDescription } from '../lib/rutaDescription'
import { usePageMeta } from '../hooks/usePageMeta'

const extraTiles = {
  Todas: { glyph: '∗', color: 'bg-tp-paper' },
  Demostraciones: { glyph: '∎', color: 'bg-tp-violet-soft' },
  General: { glyph: 'i', color: 'bg-tp-yellow' },
}
const TEMA_TILES = ['', ...PATH_TEMAS].map((value) => {
  const name = value || 'Todas'
  const tile = MAIN_AREAS.find((area) => area.name.toLowerCase() === name.toLowerCase()) || extraTiles[name]
  return { ...tile, name, value }
})

const LEVEL_LABELS = { introductorio: 'Introductorio', omm: 'OMM', avanzado: 'Avanzado' }

// Card colors rotate: violet with white text, white, mint. The list is
// alphabetical, so cards carry no number: it would suggest a study order.
const CARD_TONES = [
  { card: 'bg-tp-violet text-white', muted: 'text-white/80' },
  { card: 'bg-tp-surface text-tp-ink', muted: 'text-tp-ink-muted' },
  { card: 'bg-tp-mint text-tp-ink', muted: 'text-tp-ink-soft' },
]

export default function RutasPage() {
  usePageMeta({ title: 'Rutas de entrenamiento para la olimpiada', description: 'Rutas para prepararte para la olimpiada de matemáticas: recorridos en orden que conectan teoría, problemas y exámenes. Tú eliges el ritmo.' })
  const [query, setQuery] = useState('')
  const [params, setParams] = useSearchParams()
  const tema = PATH_TEMAS.includes(params.get('tema')) ? params.get('tema') : ''
  // One request per search; the tema tiles filter it here, so each tile can
  // show how many rutas it has, like the área tiles on Problemas.
  const [results, setResults] = useState({ requestKey: null, items: [], error: null })
  const requestKey = query.trim()
  const loading = results.requestKey !== requestKey
  const found = loading ? [] : results.items
  const paths = tema ? found.filter((path) => path.temas?.includes(tema)) : found
  const error = loading ? null : results.error
  const tiles = TEMA_TILES.map((entry) => ({ ...entry, count: loading ? null : entry.value ? found.filter((path) => path.temas?.includes(entry.value)).length : found.length }))

  useEffect(() => {
    let cancelled = false
    const search = requestKey ? `?${new URLSearchParams({ q: requestKey })}` : ''
    apiFetch(`/api/paths${search}`)
      .then((result) => !cancelled && setResults({ requestKey, items: result.items.filter((path) => !path.lessonOnly), error: null }))
      .catch((requestError) => !cancelled && setResults({ requestKey, items: [], error: requestError.message }))
    return () => { cancelled = true }
  }, [requestKey])

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-tp-paper pt-[72px] text-tp-ink">
        <PageHero
          id="rutas-titulo"
          kicker="Rutas"
          title={<>Guías para avanzar con <Mark variant="arrow" color="var(--tp-violet)" width={6} delay={400}>dirección</Mark>.</>}
          lead="Explora recorridos que conectan contenido, práctica y siguientes pasos. Tú eliges el ritmo."
          artClassName="absolute right-6 top-1/2 hidden -translate-y-1/2 xl:block xl:right-10"
          art={<div className="flex items-end gap-2"><Mascot pose="peri-estudioso" className="mb-9 h-[150px]" /><div className="flex flex-col items-end gap-1"><RouteGraph className="w-[min(300px,21vw)]" /><p aria-hidden="true" className="tp-hand -rotate-2 pr-4 text-[24px]">¡pasa el mouse por los puntos!</p></div></div>}
        />

        <section aria-label="Rutas publicadas" className="tp-container py-16 lg:py-20">
          <div className="tp-card-soft mb-8 flex flex-col gap-6 bg-tp-surface p-5 sm:p-6">
            <label className="text-sm font-bold text-tp-ink">Buscar rutas
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} className="tp-input mt-2 bg-tp-paper" />
            </label>
            <fieldset>
              <legend className="text-sm font-bold text-tp-ink">Tema</legend>
              <div className="mt-2 grid grid-cols-2 gap-3 md:grid-cols-4 [&_.font-display]:break-words [&_.font-display]:hyphens-auto">
                {tiles.map((entry) => {
                  const active = tema === entry.value
                  return <AreaTile key={entry.name} entry={entry} active={active}
                    onClick={() => setParams(entry.value && !active ? { tema: entry.value } : {})} />
                })}
              </div>
            </fieldset>
          </div>
          {loading && <><p className="sr-only">Cargando Rutas…</p><SkeletonGrid count={3} strip={false} strong className="grid gap-8 md:grid-cols-2 xl:grid-cols-3" /></>}
          {error && <p className="tp-card-quiet bg-tp-orange-soft p-4">No fue posible cargar las Rutas: {error}</p>}
          {!loading && !error && paths.length === 0 && <div className="tp-card-soft flex items-center gap-5 bg-tp-surface p-6"><RandomMascot className="h-24 w-auto shrink-0" wideClassName="h-16 w-auto shrink-0" /><p className="text-[17px] text-tp-ink-soft">{tema || query ? 'No hay rutas que coincidan con tu búsqueda.' : 'Todavía no hay Rutas publicadas.'}</p></div>}
          <div className="grid gap-8 md:grid-cols-2 xl:grid-cols-3">
            {paths.map((path, index) => {
              const tone = CARD_TONES[index % CARD_TONES.length]
              return (
                <Link key={path._id} to={`/rutas/${path.slug}`} className={`tp-card tp-lift group relative flex flex-col gap-4 p-7 ${tone.card}`}>
                  <div className="flex items-center justify-between gap-4">
                    <span className="tp-sticker -rotate-2 bg-tp-surface">Ruta</span>
                    {path.level && <span className="tp-pill bg-tp-yellow text-xs">{LEVEL_LABELS[path.level]}</span>}
                  </div>
                  <h2 className="pt-5 font-display text-[30px] font-extrabold leading-[1.05] tracking-[-0.03em]">{path.title}</h2>
                  {rutaDescription(path) && <p className={`text-[15px] leading-6 ${tone.muted}`}>{rutaDescription(path)}</p>}
                  {path.temas?.length > 0 && <div className="flex flex-wrap gap-2">{path.temas.map((name) => <span key={name} className="tp-pill bg-tp-surface text-xs text-tp-ink">{name}</span>)}</div>}
                  <span className="mt-auto pt-2 text-[15px] font-extrabold">Explorar<span aria-hidden="true" className="inline-block transition-transform group-hover:translate-x-1">{' →'}</span></span>
                </Link>
              )
            })}
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
