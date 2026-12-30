import { useId, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import PanelShell, { LoadState, PanelNotice, Segmented } from '../../components/panel/PanelShell'
import MathText from '../../components/math/MathText'
import AutorChip from '../../components/profile/AutorChip'
import SolutionEditor from '../../components/solutions/SolutionEditor'
import ReviewImages from '../../components/images/ReviewImages'
import { DeleteSolution } from '../../components/solutions/CommunitySolutions'
import { apiFetch } from '../../lib/api'
import { editProblemPath, useApiData } from '../../lib/panel'
import { longDate } from '../../lib/profile'
import { folderPathNames, normalize } from '../../lib/submissions'

const TABS = [
  { value: 'carpetas', label: 'Carpetas' },
  { value: 'problemas', label: 'Problemas' },
  { value: 'soluciones', label: 'Soluciones' },
]
const LINK = 'inline-flex min-h-11 items-center px-1 text-sm font-bold text-tp-violet underline underline-offset-2'
const QUIET = 'inline-flex min-h-11 items-center px-1 text-sm font-semibold text-tp-ink-muted underline underline-offset-2 hover:text-tp-ink'
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`
// Editors never see internal codes: «USAMO › USAMO 2021 · Problema 1».
const problemLabel = (problem) => (problem.folder
  ? `${problem.folder.path.join(' › ')}${problem.problemNumber ? ` · Problema ${problem.problemNumber}` : ''}`
  : problem.titulo || 'Problema')

// /panel/edicion — editors and admins fix content that is already approved
// or pending: the exam folder tree, problems and community solutions.
export default function EdicionPage() {
  return (
    <PanelShell title="Edición" lead="Corrige carpetas de examen, problemas y soluciones, publicados o en revisión.">
      {(auth) => <Edicion auth={auth} />}
    </PanelShell>
  )
}

function Edicion({ auth }) {
  const [params, setParams] = useSearchParams()
  const tab = TABS.some((t) => t.value === params.get('tab')) ? params.get('tab') : 'carpetas'
  const go = (next) => setParams(Object.fromEntries(Object.entries(next).filter(([, value]) => value)), { replace: true })
  return (
    <div className="flex flex-col gap-8">
      <Segmented label="Sección" value={tab} onChange={(value) => go({ tab: value })} options={TABS} />
      {tab === 'carpetas' && <Carpetas token={auth.token} onProblems={(folder) => go({ tab: 'problemas', carpeta: folder })} />}
      {tab === 'problemas' && <Problemas auth={auth} q={params.get('q') || ''} folder={params.get('carpeta')} go={go} />}
      {tab === 'soluciones' && <Soluciones auth={auth} q={params.get('q') || ''} go={go} />}
    </div>
  )
}

function SearchForm({ label, placeholder, initial, onSearch, children }) {
  const id = useId()
  const [text, setText] = useState(initial)
  return (
    <form role="search" onSubmit={(event) => { event.preventDefault(); onSearch(text.trim()) }} className="flex max-w-[840px] flex-col gap-2">
      <label htmlFor={id} className="text-sm font-bold">{label}</label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input id={id} type="search" value={text} onChange={(event) => setText(event.target.value)} placeholder={placeholder} autoComplete="off" className="tp-input flex-1" />
        <button type="submit" className="tp-button bg-tp-ink px-5 text-sm font-bold text-white">Buscar</button>
      </div>
      {children}
    </form>
  )
}

function ErrorBox({ text }) {
  return text ? <p role="alert" className="rounded-[10px] border-2 border-tp-ink bg-tp-coral-soft px-3 py-2 text-sm font-semibold text-tp-ink">{text}</p> : null
}

// --- Carpetas ------------------------------------------------------------------

const ACTIONS = [
  { value: 'crear', label: 'Crear subcarpeta' },
  { value: 'renombrar', label: 'Renombrar' },
  { value: 'mover', label: 'Mover a…' },
  { value: 'fusionar', label: 'Fusionar con…' },
  { value: 'eliminar', label: 'Eliminar' },
]

function descendantsOf(id, folders) {
  const ids = new Set([String(id)])
  let grew = true
  while (grew) {
    grew = false
    for (const folder of folders) {
      if (folder.parent && ids.has(String(folder.parent)) && !ids.has(String(folder._id))) {
        ids.add(String(folder._id))
        grew = true
      }
    }
  }
  return ids
}

const pathText = (id, folders) => folderPathNames(id, folders).slice(1).join(' › ') || 'Exámenes'
// Every typed word appears somewhere in the path («centro 2019» finds
// «Centroamericana › 2019»); accents and capitals are ignored.
const pathMatches = (id, folders, search) => {
  const words = normalize(search).split(/\s+/).filter(Boolean)
  const path = normalize(pathText(id, folders))
  return words.length > 0 && words.every((word) => path.includes(word))
}

function Carpetas({ token, onProblems }) {
  const tree = useApiData('/api/edicion/folders', token)
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState(() => new Set())
  const [editing, setEditing] = useState(null)
  const [notice, setNotice] = useState('')
  const folders = tree.data
  if (!folders) return <LoadState loading={tree.loading} error={tree.error} />
  const root = folders.find((folder) => !folder.parent)
  if (!root) return <PanelNotice kicker="Sin carpetas" text="Todavía no hay carpetas de examen." />

  const children = (id) => folders.filter((folder) => String(folder.parent) === String(id))
  const wanted = normalize(search)
  const matches = wanted ? folders.filter((folder) => folder.parent && pathMatches(folder._id, folders, search)) : []
  const toggle = (id) => setExpanded((current) => {
    const next = new Set(current)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  })
  const done = (message) => {
    setEditing(null)
    setNotice(message)
    tree.reload()
  }
  const row = (folder, depth, { flat = false } = {}) => (
    <FolderRow
      key={folder._id}
      folder={folder}
      folders={folders}
      depth={depth}
      flat={flat}
      kids={children(folder._id)}
      open={flat || expanded.has(folder._id) || folder === root}
      onToggle={() => toggle(folder._id)}
      editing={editing === folder._id}
      onEdit={() => { setNotice(''); setEditing(editing === folder._id ? null : folder._id) }}
      onProblems={() => onProblems(folder._id)}
      token={token}
      onDone={done}
      renderChild={(child) => row(child, depth + 1)}
    />
  )

  return (
    <section aria-label="Carpetas de examen" className="flex max-w-[960px] flex-col gap-5">
      <label className="flex max-w-[640px] flex-col gap-1 text-sm font-bold">Buscar carpeta
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Por ejemplo: USAMO 2021 o Jalisco" autoComplete="off" className="tp-input font-normal" />
      </label>
      {notice && <p role="status" className="rounded-[10px] border-2 border-tp-ink bg-tp-mint-soft px-4 py-3 text-sm font-semibold">{notice}</p>}
      {wanted
        ? (matches.length
          ? <ul className="flex flex-col gap-2">{matches.map((folder) => row(folder, 0, { flat: true }))}</ul>
          : <p className="text-tp-ink-muted">Ninguna carpeta coincide.</p>)
        : <ul className="flex flex-col gap-2">{row(root, 0)}</ul>}
    </section>
  )
}

function FolderRow({ folder, folders, depth, flat, kids, open, onToggle, editing, onEdit, onProblems, token, onDone, renderChild }) {
  const isRoot = !folder.parent
  const meta = [folder.problems && plural(folder.problems, 'problema', 'problemas'), kids.length && plural(kids.length, 'subcarpeta', 'subcarpetas')].filter(Boolean).join(' · ')
  return (
    <li>
      <div className={`rounded-[14px] border-2 border-tp-ink bg-tp-surface ${editing ? 'shadow-[4px_4px_0_var(--tp-ink)]' : ''}`} style={{ marginLeft: flat ? 0 : `${Math.min(depth, 6) * 20}px` }}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2">
          {!flat && kids.length > 0 && !isRoot
            ? <button type="button" onClick={onToggle} aria-expanded={open} aria-label={`${open ? 'Cerrar' : 'Abrir'} «${folder.name}»`} className="grid size-11 shrink-0 place-items-center rounded-lg text-xl font-black hover:bg-tp-yellow-soft"><span aria-hidden="true">{open ? '▾' : '▸'}</span></button>
            : <span aria-hidden="true" className="size-11 shrink-0" />}
          <span className="min-w-0 flex-1">
            <span className="font-bold">{flat ? pathText(folder._id, folders) : folder.name}</span>
            {folder.reviewStatus === 'pending' && <span className="tp-pill ml-2 bg-tp-yellow-soft text-xs">En revisión</span>}
            {meta && <span className="block text-sm text-tp-ink-muted">{meta}</span>}
          </span>
          {folder.problems > 0 && <button type="button" onClick={onProblems} className={QUIET}>Ver problemas</button>}
          <button type="button" onClick={onEdit} aria-expanded={editing} className="tp-button bg-tp-surface px-4 text-sm font-bold">{editing ? 'Cerrar' : 'Editar'}</button>
        </div>
        {editing && <FolderActions folder={folder} folders={folders} kids={kids} token={token} onDone={onDone} />}
      </div>
      {!flat && open && kids.length > 0 && <ul className="mt-2 flex flex-col gap-2">{kids.map(renderChild)}</ul>}
    </li>
  )
}

function FolderActions({ folder, folders, kids, token, onDone }) {
  const options = folder.parent ? ACTIONS : ACTIONS.slice(0, 1)
  const [action, setAction] = useState(options.length === 1 ? options[0].value : null)
  return (
    <div className="flex flex-col gap-4 border-t-2 border-dashed border-tp-rule px-4 py-4">
      {options.length > 1 && <Segmented label={`Acciones para «${folder.name}»`} value={action} onChange={setAction} options={options} />}
      {action && <ActionForm key={action} action={action} folder={folder} folders={folders} kids={kids} token={token} onDone={onDone} />}
    </div>
  )
}

const REQUESTS = {
  crear: (folder, { name }) => ['/api/edicion/folders', { parent: folder._id, name }],
  renombrar: (folder, { name }) => [`/api/edicion/folders/${folder._id}/rename`, { name }],
  mover: (folder, { target }) => [`/api/edicion/folders/${folder._id}/move`, { parent: target }],
  fusionar: (folder, { target }) => [`/api/edicion/folders/${folder._id}/merge`, { into: target }],
  eliminar: (folder, { target }) => [`/api/edicion/folders/${folder._id}/delete`, target ? { into: target } : {}],
}
const DONE = {
  crear: 'Carpeta creada.',
  renombrar: 'Carpeta renombrada.',
  mover: 'Carpeta movida.',
  fusionar: 'Carpetas fusionadas.',
  eliminar: 'Carpeta eliminada.',
}

function ActionForm({ action, folder, folders, kids, token, onDone }) {
  const id = useId()
  const [name, setName] = useState(action === 'renombrar' ? folder.name : '')
  const [target, setTarget] = useState(null)
  const [needsTarget, setNeedsTarget] = useState(action === 'mover' || action === 'fusionar' || (action === 'eliminar' && (folder.problems > 0 || kids.length > 0)))
  const [state, setState] = useState({ busy: false, error: '', changes: null })
  const usesName = action === 'crear' || action === 'renombrar'
  const inside = descendantsOf(folder._id, folders)
  const exclude = new Set([...inside, ...(action === 'mover' ? [String(folder.parent)] : [])])
  const ready = usesName ? name.trim().length > 0 : !needsTarget || Boolean(target)

  const send = async (apply) => {
    setState((current) => ({ ...current, busy: true, error: '' }))
    const [path, body] = REQUESTS[action](folder, { name, target })
    try {
      const result = await apiFetch(path, { method: 'POST', token, body: { ...body, apply } })
      if (apply) onDone(DONE[action])
      else setState({ busy: false, error: '', changes: result.changes })
    } catch (error) {
      if (action === 'eliminar' && /Elige a qué carpeta/.test(error.message)) setNeedsTarget(true)
      setState({ busy: false, error: error.message, changes: null })
    }
  }
  const edit = (fn) => (value) => { fn(value); setState({ busy: false, error: '', changes: null }) }

  return (
    <div className="flex flex-col gap-4">
      {usesName && (
        <label htmlFor={id} className="flex max-w-[480px] flex-col gap-1 text-sm font-bold">{action === 'crear' ? `Nombre de la carpeta nueva dentro de «${folder.name}»` : 'Nombre nuevo'}
          <input id={id} value={name} onChange={(event) => edit(setName)(event.target.value)} maxLength={80} className="tp-input font-normal" />
        </label>
      )}
      {needsTarget && (
        <FolderChooser
          label={action === 'mover' ? `Mover «${folder.name}» dentro de` : action === 'fusionar' ? `Fusionar «${folder.name}» con` : 'Pasar su contenido a'}
          folders={folders}
          exclude={exclude}
          allowRoot={action === 'mover'}
          value={target}
          onChange={edit(setTarget)}
        />
      )}
      <ErrorBox text={state.error} />
      {state.changes ? (
        <div className="flex flex-col gap-3 rounded-[14px] border-2 border-tp-ink bg-tp-yellow-soft p-4">
          <p className="text-xs font-black uppercase tracking-[0.12em]">Esto va a cambiar</p>
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm leading-6">{state.changes.map((line) => <li key={line}>{line}</li>)}</ul>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" disabled={state.busy} onClick={() => send(true)} className="tp-button bg-tp-ink px-5 text-sm font-bold text-white disabled:opacity-60">{state.busy ? 'Aplicando…' : 'Aplicar cambios'}</button>
            <button type="button" onClick={() => setState({ busy: false, error: '', changes: null })} className={QUIET}>Cancelar</button>
          </div>
        </div>
      ) : (
        <div>
          <button type="button" disabled={state.busy || !ready} onClick={() => send(false)} className="tp-button bg-tp-violet px-5 text-sm font-bold text-white disabled:opacity-50">{state.busy ? 'Revisando…' : 'Revisar cambios'}</button>
        </div>
      )}
    </div>
  )
}

// Pick an approved exam folder by typing part of its path.
function FolderChooser({ label, folders, exclude, allowRoot, value, onChange }) {
  const id = useId()
  const [search, setSearch] = useState('')
  const wanted = normalize(search)
  const usable = folders.filter((folder) => folder.reviewStatus !== 'pending' && !exclude.has(String(folder._id)) && (allowRoot || folder.parent))
  const matches = wanted ? usable.filter((folder) => pathMatches(folder._id, folders, search)).slice(0, 8) : []
  const root = allowRoot ? usable.find((folder) => !folder.parent) : null
  return (
    <div className="flex max-w-[640px] flex-col gap-2">
      <label htmlFor={id} className="text-sm font-bold">{label}</label>
      {value
        ? <p className="flex flex-wrap items-center gap-2 text-sm"><strong>{pathText(value, folders)}</strong><button type="button" onClick={() => onChange(null)} className={QUIET}>Cambiar</button></p>
        : <>
          <input id={id} type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Escribe parte del nombre" autoComplete="off" className="tp-input" />
          {root && !wanted && (
            <button type="button" onClick={() => onChange(String(root._id))} className="min-h-11 self-start rounded-[10px] border-2 border-dashed border-tp-ink px-3 text-left text-sm font-semibold hover:bg-tp-yellow-soft">Exámenes (primer nivel)</button>
          )}
          {matches.length > 0 && (
            <ul className="flex flex-col gap-1.5">
              {matches.map((folder) => (
                <li key={folder._id}><button type="button" onClick={() => { onChange(String(folder._id)); setSearch('') }} className="min-h-11 w-full rounded-[10px] border-2 border-dashed border-tp-ink px-3 py-2 text-left text-sm font-semibold hover:bg-tp-yellow-soft">{pathText(folder._id, folders)}</button></li>
              ))}
            </ul>
          )}
          {wanted && !matches.length && <p className="text-sm text-tp-ink-muted">Ninguna carpeta aprobada coincide.</p>}
        </>}
    </div>
  )
}

// --- Problemas -----------------------------------------------------------------

const STATUS = { draft: 'No publicado', pending: 'En revisión', archived: 'Archivado' }

function Problemas({ auth, q, folder, go }) {
  const { token } = auth
  const location = useLocation()
  const query = new URLSearchParams({ ...(q ? { q } : {}), ...(folder ? { folder } : {}) }).toString()
  const result = useApiData(query ? `/api/edicion/problems?${query}` : null, token)
  const tree = useApiData(folder ? '/api/edicion/folders' : null, token)
  const items = result.data?.items
  return (
    <section aria-label="Problemas" className="flex flex-col gap-6">
      <SearchForm key={q} label="Buscar problema" placeholder="Texto del enunciado, carpeta o @autor" initial={q} onSearch={(text) => go({ tab: 'problemas', q: text, carpeta: folder })}>
        {folder && tree.data && (
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <span className="tp-pill bg-tp-sky-soft text-xs">Carpeta: {pathText(folder, tree.data)}</span>
            <button type="button" onClick={() => go({ tab: 'problemas', q })} className={QUIET}>Quitar</button>
          </p>
        )}
      </SearchForm>
      {query && !items && <LoadState loading={result.loading} error={result.error} />}
      {items && !items.length && <p className="text-tp-ink-muted">Ningún problema coincide.</p>}
      {items?.length > 0 && (
        <ul className="flex max-w-[960px] flex-col gap-3">
          {items.map((problem) => (
            <li key={problem._id} className="tp-card-soft flex flex-col gap-2 bg-tp-surface p-4 sm:p-5">
              <ProblemRow problem={problem} auth={auth} back={`${location.pathname}${location.search}`} />
            </li>
          ))}
        </ul>
      )}
      {result.data?.more && <p className="text-sm text-tp-ink-muted">Hay más resultados. Escribe algo más preciso.</p>}
    </section>
  )
}

function ProblemRow({ problem, auth, back }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <p className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-bold">{problemLabel(problem)}</span>
        {problem.publicationStatus !== 'published' && <span className="tp-pill bg-tp-yellow-soft text-xs">{STATUS[problem.publicationStatus] ?? 'No publicado'}</span>}
        {problem.author && <span className="text-tp-ink-muted">@{problem.author}</span>}
      </p>
      <MathText text={problem.enunciado} className="tp-reading-text line-clamp-3 leading-7" />
      <div className="flex flex-wrap items-center gap-3">
        <Link to={editProblemPath(problem._id)} state={{ from: back }} className="tp-button bg-tp-surface px-4 text-sm font-bold">Editar</Link>
        {problem.solutions > 0 && <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} className="tp-button bg-tp-violet-soft px-4 text-sm font-bold">{open ? 'Ocultar soluciones' : `Soluciones (${problem.solutions})`}</button>}
        {problem.publicationStatus === 'published' && <Link to={`/entrenamiento/problemas/${problem._id}`} className={LINK}>Ver problema</Link>}
      </div>
      {open && <ProblemSolutions problemId={problem._id} auth={auth} />}
    </>
  )
}

// The published community solutions of one problem, each with «Editar» and «Eliminar».
function ProblemSolutions({ problemId, auth }) {
  const result = useApiData(`/api/edicion/solutions?problem=${problemId}`, auth.token)
  const items = result.data?.items
  if (!items) return <LoadState loading={result.loading} error={result.error} />
  if (!items.length) return <p className="text-sm text-tp-ink-muted">Ya no tiene soluciones publicadas.</p>
  return (
    <ul className="flex flex-col gap-3 border-t-2 border-dashed border-tp-rule pt-3">
      {items.map((item) => <SolutionRow key={item.id} item={item} auth={auth} onChanged={result.reload} inProblem />)}
    </ul>
  )
}

// --- Soluciones ----------------------------------------------------------------

function Soluciones({ auth, q, go }) {
  const result = useApiData(`/api/edicion/solutions${q ? `?q=${encodeURIComponent(q)}` : ''}`, auth.token)
  const items = result.data?.items
  return (
    <section aria-label="Soluciones" className="flex flex-col gap-6">
      <SearchForm key={q} label="Buscar solución" placeholder="Texto del problema o @autor" initial={q} onSearch={(text) => go({ tab: 'soluciones', q: text })} />
      {!items && <LoadState loading={result.loading} error={result.error} />}
      {items && !items.length && <p className="text-tp-ink-muted">{q ? 'Ninguna solución publicada coincide.' : 'Todavía no hay soluciones de la comunidad publicadas.'}</p>}
      {items?.length > 0 && (
        <ul className="flex max-w-[960px] flex-col gap-3">
          {items.map((item) => <SolutionRow key={item.id} item={item} auth={auth} onChanged={result.reload} />)}
        </ul>
      )}
      {result.data?.more && <p className="text-sm text-tp-ink-muted">Se muestran las 50 más recientes. Busca para encontrar otras.</p>}
    </section>
  )
}

function SolutionRow({ item, auth, onChanged, inProblem = false }) {
  const [mode, setMode] = useState(null) // null | editing | deleting
  const [notice, setNotice] = useState('')
  const own = item.author?.username === auth.user?.username
  const save = async (draft) => {
    await apiFetch(`/api/solutions/${item.id}`, { method: 'PUT', token: auth.token, body: draft })
    setMode(null)
    setNotice('Cambios publicados. Avisamos a la persona autora.')
    onChanged()
  }
  const remove = async (reason) => {
    await apiFetch(`/api/solutions/${item.id}`, { method: 'DELETE', token: auth.token, body: reason ? { reason } : {} })
    setMode(null)
    onChanged()
  }
  return (
    <li className={`flex flex-col gap-3 ${inProblem ? 'rounded-[14px] border-2 border-tp-ink bg-tp-paper p-4' : 'tp-card-soft bg-tp-surface p-4 sm:p-5'}`}>
      <p className="flex flex-wrap items-center gap-2 text-sm">
        {!inProblem && (item.problem
          ? <Link to={`/entrenamiento/problemas/${item.problem._id}`} className="font-bold underline underline-offset-2 hover:text-tp-violet">{problemLabel(item.problem)}</Link>
          : <span className="font-bold">Problema eliminado</span>)}
        <span className="text-tp-ink-muted">Publicada el {longDate(item.approvedAt)}{item.edited ? ` · editada el ${longDate(item.edited.at)}` : ''}</span>
      </p>
      {item.author ? <AutorChip author={item.author} label="Solución de" /> : <span className="text-sm">Solución de una cuenta eliminada</span>}
      {mode !== 'editing' && <MathText text={item.body} className="tp-reading-text line-clamp-6 whitespace-pre-wrap leading-7" />}
      {mode !== 'editing' && <ReviewImages images={item.images} />}
      {notice && <p role="status" className="text-sm font-semibold">{notice}</p>}
      {mode === null && (
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => { setNotice(''); setMode('editing') }} className="tp-button bg-tp-surface px-4 text-sm font-bold">Editar</button>
          <button type="button" onClick={() => { setNotice(''); setMode('deleting') }} className={QUIET}>Eliminar</button>
        </div>
      )}
      {mode === 'editing' && (
        <SolutionEditor initial={item.body} original={item.body} initialImages={item.images} originalImages={item.images} token={auth.token} help="Tu cambio se publica al momento. La solución sigue con el nombre de su autor y le avisaremos." onSave={save} onCancel={() => setMode(null)} />
      )}
      {mode === 'deleting' && <DeleteSolution own={own} onDelete={remove} onCancel={() => setMode(null)} />}
    </li>
  )
}
