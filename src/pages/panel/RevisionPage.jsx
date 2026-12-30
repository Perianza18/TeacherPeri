import AutorChip from '../../components/profile/AutorChip'
import ProposalTextField from '../../components/submissions/ProposalTextField'
import ExamTitleField from '../../components/submissions/ExamTitleField'
import { useEffect, useId, useState } from 'react'
import { Link } from 'react-router-dom'
import PanelShell, { CloseActions, LoadState, PanelNotice, Segmented } from '../../components/panel/PanelShell'
import MathText from '../../components/math/MathText'
import ReviewImages from '../../components/images/ReviewImages'
import VocabularyPicker from '../../components/submissions/VocabularyPicker'
import ExamFolderPicker from '../../components/submissions/ExamFolderPicker'
import { apiFetch } from '../../lib/api'
import { editLessonPath, editProblemPath, fechaHora, useApiData } from '../../lib/panel'
import { wordDiff } from '../../lib/wordDiff'

const LEVEL_TONES = { error: 'bg-tp-orange-soft', warning: 'bg-tp-yellow-soft', info: 'bg-tp-sky-soft' }
function Findings({ findings }) {
  if (!findings?.length) return <p className="text-sm text-tp-ink-muted">Revisiones automáticas: todo bien.</p>
  return (
    <ul className="flex flex-col gap-1.5" aria-label="Revisiones automáticas">
      {findings.map((finding) => <li key={`${finding.code}-${finding.message}`} className={`rounded-[10px] px-3 py-2 text-sm ${LEVEL_TONES[finding.level]}`}>{finding.message}</li>)}
    </ul>
  )
}

function Proposal({ data, label }) {
  return (
    <div className="flex flex-col gap-2">
      {label && <p className="text-xs font-black uppercase tracking-[0.12em] text-tp-ink-muted">{label}</p>}
      <MathText text={data.enunciado} className="tp-reading-text whitespace-pre-wrap break-words leading-7" />
      <ReviewImages images={data.images} />
      {data.solution && (
        <details className="rounded-[10px] border-2 border-dashed border-tp-rule px-4 py-2">
          <summary className="min-h-11 cursor-pointer content-center text-sm font-bold">Solución que propone</summary>
          <MathText text={data.solution} className="tp-reading-text whitespace-pre-wrap break-words pb-2 leading-7" />
        </details>
      )}
      <p className="flex flex-wrap gap-2 text-sm">
        {data.isExam && <span className="tp-pill bg-tp-surface text-xs">{data.examFolder?.replace(/^Exámenes › /, '') ?? 'Sin carpeta'}{data.problemNumber ? ` · Problema ${data.problemNumber}` : ''}</span>}
        {data.topics.map((name) => <span key={name} className="tp-pill bg-tp-sky-soft text-xs">{name}</span>)}
        {data.tags.map((name) => <span key={name} className="tp-pill bg-tp-violet-soft text-xs">{name}</span>)}
      </p>
    </div>
  )
}

function ReviewToggle({ open, onClick }) {
  return <div>
    <button type="button" aria-expanded={open} onClick={onClick} className="tp-button bg-tp-surface px-4 text-sm font-bold">{open ? 'Cerrar' : 'Revisar'}</button>
  </div>
}

function RevertButton({ disabled, onClick }) {
  return <button type="button" disabled={disabled} onClick={onClick} className="tp-button self-start bg-tp-surface px-3 text-sm font-bold disabled:opacity-50">Revertir a original</button>
}

function ReviewActions({ initialMessage = '', onAction, canSave, children }) {
  const [message, setMessage] = useState(initialMessage)
  const [reason, setReason] = useState('')
  const [rejecting, setRejecting] = useState(false)
  const act = (action) => onAction(action, { reason, message })
  return <>
    <label className="flex flex-col gap-2 text-sm font-bold">Mensaje para el autor (opcional)
      <textarea value={message} onChange={(event) => setMessage(event.target.value)} maxLength={500} rows={2} placeholder="Ej.: ¡Gracias por tu problema!" className="tp-input font-normal" />
    </label>
    {children}
    {rejecting && <label className="flex flex-col gap-2 text-sm font-bold">Motivo del rechazo
      <textarea autoFocus value={reason} onChange={(event) => setReason(event.target.value)} maxLength={1000} rows={2} className="tp-input font-normal" />
    </label>}
    <div className="flex flex-wrap gap-3">
      <button type="button" onClick={() => act('approve')} className="tp-button bg-tp-mint px-4 font-bold">Aprobar</button>
      {canSave && <button type="button" onClick={() => act('save')} className="tp-button bg-tp-surface px-4 font-bold">Guardar cambios</button>}
      <button type="button" disabled={rejecting && reason.trim().length < 5} onClick={() => rejecting ? act('reject') : setRejecting(true)} className="tp-button bg-tp-coral px-4 font-bold disabled:opacity-50">{rejecting ? 'Confirmar rechazo' : 'Rechazar'}</button>
      {rejecting && <button type="button" onClick={() => setRejecting(false)} className="min-h-11 px-2 underline">Cancelar</button>}
    </div>
  </>
}

function ReviewErrorNotice({ error }) {
  return error && <p role="alert" className="rounded-xl bg-tp-orange-soft p-3 font-semibold">{error}</p>
}

// Load the editable proposal only when a reviewer opens its card.
function ReviewForm({ id, token, vocab, onDone }) {
  const detail = useApiData(`/api/review/submissions/${id}`, token)
  const d = detail.data
  if (!d) return <LoadState loading={detail.loading} error={detail.error} />
  return <ReviewFields key={d.id} d={d} token={token} vocab={vocab} onDone={onDone} />
}

function ReviewFields({ d, token, vocab, onDone }) {
  const [form, setForm] = useState({
    ...d.proposedIds, enunciado: d.proposed.enunciado, solution: d.proposed.solution || '',
    images: d.proposed.images, problemNumber: d.proposedIds.problemNumber ?? '',
  })
  const [version, setVersion] = useState(d.updatedAt)
  const [state, setState] = useState({ busy: false, error: '', saved: false, checks: [] })
  const update = (fields) => {
    setForm((current) => ({ ...current, ...fields }))
    setState((current) => ({ ...current, saved: false }))
  }
  const set = (field, value) => update({ [field]: value })
  const act = async (action, { reason, message }) => {
    setState({ busy: true, error: '', saved: false, checks: [] })
    try {
      const result = await apiFetch(`/api/review/submissions/${d.id}/${action}`, { method: 'POST', token,
        body: { proposal: form, reason, message, updatedAt: version } })
      if (action === 'save') {
        setVersion(result.updatedAt)
        setState({ busy: false, error: '', saved: true, checks: result.checks })
      }
      onDone()
    } catch (error) {
      setState({ busy: false, error: error.message, saved: false, checks: error.data?.checks || [] })
    }
  }
  const original = form.enunciado === d.originalStatement && form.solution === d.originalSolution
  return (
    <fieldset disabled={state.busy} onChange={() => setState((current) => ({ ...current, saved: false }))} className="flex min-w-0 flex-col gap-5 border-t-2 border-dashed border-tp-rule pt-5">
      {d.live && <details className="rounded-xl border-2 border-tp-rule p-3"><summary className="min-h-11 cursor-pointer content-center text-sm font-bold">Ver versión publicada</summary><Proposal data={d.live} /></details>}
      <ProposalTextField label="Enunciado" value={form.enunciado} onChange={(value) => set('enunciado', value)} />
      {(d.proposed.solution || d.originalSolution) && <ProposalTextField solution label="Solución" value={form.solution} onChange={(value) => set('solution', value)} />}
      <ReviewImages images={form.images} onRemove={(id) => set('images', form.images.filter((entry) => entry.image !== id))} />
      <RevertButton disabled={original} onClick={() => update({ enunciado: d.originalStatement, solution: d.originalSolution })} />
      <VocabularyPicker topics={vocab.topics} tags={vocab.tags} value={{ topics: form.topics, tags: form.tags }} onChange={update} />
      <div className="flex flex-col gap-3">
        <label className="inline-flex min-h-11 items-center gap-3 text-sm font-bold">
          <input type="checkbox" checked={form.isExam} onChange={(event) => set('isExam', event.target.checked)} className="h-5 w-5 accent-tp-violet" />
          Es un problema de examen
        </label>
        {form.isExam && (
          <>
            <ExamFolderPicker token={token} folders={vocab.folders} value={form.examFolder} onChange={(folderId) => set('examFolder', folderId)} onFolderCreated={vocab.addFolder} />
            <label className="max-w-xs text-sm font-semibold">
              Número de problema (opcional)
              <input type="number" min={1} max={999} inputMode="numeric" value={form.problemNumber} onChange={(event) => set('problemNumber', event.target.value)} className="tp-input mt-1 font-normal" />
            </label>
            <ExamTitleField value={form.title} number={form.problemNumber} onChange={(value) => set('title', value)} />
          </>
        )}
      </div>
      <ReviewActions initialMessage={d.authorMessage || ''} onAction={act} canSave>
        <ReviewErrorNotice error={state.error} />
        {state.checks.some((check) => check.level !== 'info') && <Findings findings={state.checks.filter((check) => check.level !== 'info')} />}
        {state.saved && <p role="status">Cambios guardados.</p>}
      </ReviewActions>
    </fieldset>
  )
}

function SubmissionCard({ item, token, vocab, onDone }) {
  const [open, setOpen] = useState(false)
  return (
    <article className="tp-card-soft flex flex-col gap-3 bg-tp-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <AutorChip author={item.proposer} />
        <time dateTime={item.createdAt} className="text-sm text-tp-ink-muted">{fechaHora(item.createdAt)}</time>
        <span className={`tp-pill text-xs ${item.kind === 'edit' ? 'bg-tp-sky-soft' : 'bg-tp-yellow-soft'}`}>{item.kind === 'edit' ? 'Cambio a un problema publicado' : 'Problema nuevo'}</span>
        {item.examFolderStatus === 'pending' && <span className="tp-pill bg-tp-yellow-soft text-xs">Carpeta en revisión</span>}
        {item.findings.some((f) => f.code === 'topic-pending') && <span className="tp-pill bg-tp-yellow-soft text-xs">Tema en revisión</span>}

      </div>
      {!open && <Proposal data={item} />}
      {!open && item.findings.some((f) => f.level !== 'info') && <Findings findings={item.findings.filter((f) => f.level !== 'info')} />}
      <ReviewToggle open={open} onClick={() => setOpen((value) => !value)} />
      {open && <ReviewForm id={item.id} token={token} vocab={vocab} onDone={onDone} />}
    </article>
  )
}

function FolderCard({ folder, token, onDone }) {
  const id = useId()
  const [name, setName] = useState('')
  const [reason, setReason] = useState('')
  const [state, setState] = useState({ busy: false, error: null })
  const act = async (path, body) => {
    setState({ busy: true, error: null })
    try {
      await apiFetch(path, { method: 'POST', token, body })
      setState({ busy: false, error: null })
      setName('')
      onDone()
    } catch (error) {
      setState({ busy: false, error: error.message })
    }
  }
  return (
    <article className="tp-card-soft flex flex-col gap-3 bg-tp-surface p-5">
      <h3 className="font-bold">{folder.path.replace(/^Exámenes › /, '')}</h3>
      <p className="text-sm text-tp-ink-muted">@{folder.createdBy ?? '—'} · {fechaHora(folder.createdAt)} · {folder.pendingSubmissions} {folder.pendingSubmissions === 1 ? 'envío la usa' : 'envíos la usan'}</p>
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={state.busy} onClick={() => act(`/api/review/folders/${folder.id}/approve`)} className="tp-button bg-tp-mint px-4 text-sm font-bold text-tp-ink disabled:opacity-60">Aprobar carpeta</button>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <label htmlFor={`${id}-nombre`} className="flex-1 text-sm font-bold">Nuevo nombre
          <input id={`${id}-nombre`} value={name} onChange={(event) => setName(event.target.value)} maxLength={80} className="tp-input mt-1 font-normal" />
        </label>
        <button type="button" disabled={state.busy || !name.trim()} onClick={() => act(`/api/review/folders/${folder.id}/rename`, { name })} className="tp-button bg-tp-surface px-4 text-sm font-bold disabled:opacity-60">Renombrar</button>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <label htmlFor={`${id}-motivo`} className="flex-1 text-sm font-bold">Motivo del rechazo
          <input id={`${id}-motivo`} value={reason} onChange={(event) => setReason(event.target.value)} maxLength={300} className="tp-input mt-1 font-normal" />
        </label>
        <button type="button" disabled={state.busy || reason.trim().length < 5} onClick={() => act(`/api/review/folders/${folder.id}/reject`, { reason })} className="tp-button bg-tp-orange px-4 text-sm font-bold text-tp-ink disabled:opacity-60">Rechazar</button>
      </div>
      {state.error && <p role="alert" className="text-sm font-semibold text-red-700">{state.error}</p>}
    </article>
  )
}

// A tema someone proposed: approve it, join it with an existing one (its name
// becomes another name of that tema, so the search finds it), rename or reject.
function TopicCard({ topic, token, topics, onDone }) {
  const id = useId()
  const [into, setInto] = useState('')
  const [name, setName] = useState('')
  const [reason, setReason] = useState('')
  const [state, setState] = useState({ busy: false, error: null })
  const act = async (path, body) => {
    setState({ busy: true, error: null })
    try {
      await apiFetch(path, { method: 'POST', token, body })
      setState({ busy: false, error: null })
      onDone()
    } catch (error) {
      setState({ busy: false, error: error.message })
    }
  }
  const byId = new Map(topics.map((t) => [String(t._id), t]))
  const own = byId.get(topic.id)
  const approved = topics.filter((t) => t.parent && t.reviewStatus !== 'pending')
  const areaOf = (t) => byId.get(String(t.parent))?.name || ''
  // The same área first, then the rest.
  const options = [...approved].sort((a, b) => Number(String(b.parent) === String(own?.parent)) - Number(String(a.parent) === String(own?.parent)) || areaOf(a).localeCompare(areaOf(b), 'es') || a.name.localeCompare(b.name, 'es'))
  return (
    <article className="tp-card-soft flex flex-col gap-3 bg-tp-surface p-5">
      <h3 className="font-bold"><span className="text-tp-ink-muted">{topic.area ?? 'Sin área'} › </span>{topic.name}</h3>
      <p className="text-sm text-tp-ink-muted">@{topic.createdBy ?? '—'} · {fechaHora(topic.createdAt)} · {topic.pendingSubmissions} {topic.pendingSubmissions === 1 ? 'envío lo usa' : 'envíos lo usan'}</p>
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={state.busy} onClick={() => act(`/api/review/topics/${topic.id}/approve`)} className="tp-button bg-tp-mint px-4 text-sm font-bold text-tp-ink disabled:opacity-60">Aprobar tema</button>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <label htmlFor={`${id}-unir`} className="flex-1 text-sm font-bold">¿Ya existe con otro nombre? Únelo
          <select id={`${id}-unir`} value={into} onChange={(event) => setInto(event.target.value)} className="tp-input mt-1 font-normal">
            <option value="">Elige el tema que ya existe…</option>
            {options.map((t) => <option key={t._id} value={t._id}>{areaOf(t)} › {t.name}</option>)}
          </select>
        </label>
        <button type="button" disabled={state.busy || !into} onClick={() => act(`/api/review/topics/${topic.id}/merge`, { into })} className="tp-button bg-tp-sky-soft px-4 text-sm font-bold disabled:opacity-60">Unir</button>
      </div>
      <p className="-mt-1 text-xs text-tp-ink-muted">«{topic.name}» queda como otro nombre del tema elegido y los envíos que lo usan pasan a ese tema.</p>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <label htmlFor={`${id}-nombre`} className="flex-1 text-sm font-bold">Nuevo nombre
          <input id={`${id}-nombre`} value={name} onChange={(event) => setName(event.target.value)} maxLength={60} className="tp-input mt-1 font-normal" />
        </label>
        <button type="button" disabled={state.busy || !name.trim()} onClick={() => act(`/api/review/topics/${topic.id}/rename`, { name }).then(() => setName(''))} className="tp-button bg-tp-surface px-4 text-sm font-bold disabled:opacity-60">Renombrar</button>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <label htmlFor={`${id}-motivo`} className="flex-1 text-sm font-bold">Motivo del rechazo
          <input id={`${id}-motivo`} value={reason} onChange={(event) => setReason(event.target.value)} maxLength={300} className="tp-input mt-1 font-normal" />
        </label>
        <button type="button" disabled={state.busy || reason.trim().length < 5} onClick={() => act(`/api/review/topics/${topic.id}/reject`, { reason })} className="tp-button bg-tp-orange px-4 text-sm font-bold text-tp-ink disabled:opacity-60">Rechazar</button>
      </div>
      <p className="-mt-1 text-xs text-tp-ink-muted">Al rechazarlo se quita de los envíos que lo usan.</p>
      {state.error && <p role="alert" className="text-sm font-semibold text-red-700">{state.error}</p>}
    </article>
  )
}

// Temas (pending ones too), tags and every exam folder (pending ones too).
function useVocabulary(token) {
  const [vocab, setVocab] = useState({ topics: [], tags: [], folders: [] })
  const [version, setVersion] = useState(0)
  useEffect(() => {
    let cancelled = false
    Promise.all([apiFetch('/api/review/topics', { token }), apiFetch('/api/tags'), apiFetch('/api/review/folders', { token })])
      .then(([topics, tags, folders]) => { if (!cancelled) setVocab({ topics, tags, folders }) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [token, version])
  return {
    ...vocab,
    addFolder: (folder) => setVocab((current) => ({ ...current, folders: [...current.folders, folder] })),
    reload: () => setVersion((n) => n + 1),
  }
}

// A suggestion («Sugerir un cambio») on a problem or a lesson.
function SuggestionCard({ flag, token, onDone }) {
  const isProblem = flag.targetType === 'problem'
  const href = isProblem ? `/entrenamiento/problemas/${flag.target}` : `/entrenamiento/teoria/${flag.target}`
  const close = (status) => async (note) => {
    await apiFetch(`/api/flags/${flag.id}/status`, { method: 'POST', token, body: { status, note } })
    onDone()
  }
  return (
    <article className="tp-card-soft flex flex-col gap-3 bg-tp-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="tp-pill bg-tp-violet-soft text-xs">Sugerencia</span>
        <span className={`tp-pill text-xs ${isProblem ? 'bg-tp-sky-soft' : 'bg-tp-mint-soft'}`}>{isProblem ? 'Problema' : 'Lección'}</span>
        <span className="text-sm text-tp-ink-muted">@{flag.reporter ?? 'cuenta eliminada'} · {fechaHora(flag.createdAt)}</span>
      </div>
      <h3 className="font-display text-[19px] font-extrabold leading-snug">
        <Link to={href} className="underline-offset-4 hover:text-tp-violet hover:underline">{flag.targetName}</Link>
      </h3>
      <p className="whitespace-pre-wrap break-words leading-7">{flag.message}</p>
      <div className="flex flex-wrap gap-4 text-sm font-bold">
        <Link to={isProblem ? editProblemPath(flag.target) : editLessonPath(flag.target)} className="min-h-11 content-center text-tp-violet underline underline-offset-2">{isProblem ? 'Editar problema' : 'Editar lección'}</Link>
        <Link to={href} className="min-h-11 content-center text-tp-violet underline underline-offset-2">Ver {isProblem ? 'problema' : 'lección'}</Link>
      </div>
      <CloseActions actions={[
        { label: 'Aplicada', tone: 'bg-tp-mint text-tp-ink', run: close('resolved') },
        { label: 'Descartar', tone: 'bg-tp-surface text-tp-ink', run: close('dismissed') },
      ]} />
    </article>
  )
}

// What an «Edición» changes, word by word, against the published text (raw
// LaTeX, so a fixed typo or a moved $ is easy to spot).
function SolutionDiff({ before, after }) {
  const parts = wordDiff(before, after)
  if (!parts) return <p className="text-sm text-tp-ink-muted">El texto es demasiado largo para comparar aquí; abre el problema para ver la versión publicada.</p>
  return (
    <p className="whitespace-pre-wrap break-words rounded-[10px] bg-tp-paper p-3 font-mono text-sm leading-6">
      {parts.map((part, index) => part.type === 'same'
        ? <span key={index}>{part.text}</span>
        : part.type === 'added'
          ? <ins key={index} className="bg-tp-mint-soft no-underline"><span className="sr-only">[agregado: </span>{part.text}<span className="sr-only">]</span></ins>
          : <del key={index} className="bg-tp-coral-soft"><span className="sr-only">[quitado: </span>{part.text}<span className="sr-only">]</span></del>)}
    </p>
  )
}

// A proposed solution («Proponer una solución») or an author's edit of their
// published solution («Edición»): the problem to compare with, the solution
// and its automatic checks. Accepting a new one publishes it with credit and
// gives its author points; accepting an edit replaces the published text in
// place. Rejecting needs a reason they will read.
function SolutionReviewFields({ item, token, onDone }) {
  const [body, setBody] = useState(item.body)
  const [removed, setRemoved] = useState([])
  const [state, setState] = useState({ busy: false, error: '', findings: [] })
  const update = (value) => {
    setBody(value)
    setState({ busy: false, error: '', findings: [] })
  }
  const act = async (action, { reason, message }) => {
    setState({ busy: true, error: '', findings: [] })
    try {
      const version = item.kind === 'edit' ? item.version : undefined
      await apiFetch(`/api/solutions/${item.id}/${action}`, { method: 'POST', token,
        body: action === 'approve' ? { body, message, version, ...(removed.length ? { removeImages: removed } : {}) } : { reason, message, version } })
      onDone()
    } catch (error) {
      setState({ busy: false, error: error.message, findings: error.data?.findings || [] })
    }
  }
  return (
    <fieldset disabled={state.busy} className="flex min-w-0 flex-col gap-5 border-t-2 border-dashed border-tp-rule pt-5">
      <ProposalTextField solution label="Solución" value={body} onChange={update} />
      <ReviewImages images={item.images?.filter((image) => !removed.includes(image.image))} onRemove={(id) => setRemoved((current) => [...current, id])} />
      <RevertButton disabled={body === item.body && removed.length === 0} onClick={() => { update(item.body); setRemoved([]) }} />
      <ReviewActions onAction={act}>
        <ReviewErrorNotice error={state.error} />
        {state.findings.length > 0 && <Findings findings={state.findings} />}
      </ReviewActions>
    </fieldset>
  )
}

function SolutionCard({ item, token, onDone }) {
  const [open, setOpen] = useState(false)
  const isEdit = item.kind === 'edit'
  const href = item.problem ? `/entrenamiento/problemas/${item.problem.id}` : null
  return (
    <article className="tp-card-soft flex flex-col gap-3 bg-tp-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="tp-pill bg-tp-violet-soft text-xs">Solución</span>
        {isEdit && <span className="tp-pill bg-tp-sky-soft text-xs">Edición</span>}
        {item.conflict && <span className="tp-pill bg-tp-orange-soft text-xs">Conflicto</span>}
        <span className="text-sm text-tp-ink-muted">@{item.author ?? 'cuenta eliminada'} · {fechaHora(item.createdAt)}</span>
      </div>
      <h3 className="font-display text-[19px] font-extrabold leading-snug">
        {href ? <Link to={href} className="underline-offset-4 hover:text-tp-violet hover:underline">{item.problem.codigo} «{item.problem.titulo}»</Link> : 'Problema borrado'}
      </h3>
      {item.problem && (
        <details className="rounded-[10px] border-2 border-dashed border-tp-rule px-4 py-2">
          <summary className="min-h-11 cursor-pointer content-center text-sm font-bold">Enunciado{item.problem.hasSolution ? ' (ya tiene solución oficial)' : ''}</summary>
          <MathText text={item.problem.enunciado} className="tp-reading-text whitespace-pre-wrap break-words pb-2 leading-7" />
        </details>
      )}
      {isEdit && <p className="text-sm leading-6 text-tp-ink-soft">Quien la escribió cambió su solución ya publicada. Si la apruebas, reemplaza la versión publicada (se conservan comentarios y crédito); si la rechazas, no cambia nada público.</p>}
      {item.conflict && <p className="rounded-[10px] bg-tp-orange-soft p-3 text-sm leading-6"><strong>Conflicto:</strong> un editor cambió la versión publicada después de que se envió esta edición. Compara con la versión publicada actual antes de aprobar: al aprobar, esta edición la reemplaza.</p>}
      {isEdit && (
        <details className="rounded-[10px] border-2 border-dashed border-tp-rule px-4 py-2">
          <summary className="min-h-11 cursor-pointer content-center text-sm font-bold">Ver diferencias con la versión publicada</summary>
          <div className="flex flex-col gap-3 pb-2">
            <SolutionDiff before={item.current} after={item.body} />
            <p className="text-xs font-black uppercase tracking-[0.12em] text-tp-ink-muted">Versión publicada</p>
            <MathText text={item.current} className="tp-reading-text whitespace-pre-wrap break-words leading-7" />
            <ReviewImages images={item.currentImages} />
          </div>
        </details>
      )}
      {!open && <>
        <MathText text={item.body} className="tp-reading-text whitespace-pre-wrap break-words leading-7" />
        <ReviewImages images={item.images} />
        <Findings findings={item.findings} />
      </>}
      <ReviewToggle open={open} onClick={() => setOpen((value) => !value)} />
      {open && <SolutionReviewFields key={item.version} item={item} token={token} onDone={onDone} />}
    </article>
  )
}

// /panel/revision — editors and admins review everything the community
// proposes: new problems, changes to problems, temas, exam folders and suggestions.
export default function RevisionPage() {
  return (
    <PanelShell title="Revisión">
      {(auth) => <Revision token={auth.token} />}
    </PanelShell>
  )
}

function Revision({ token }) {
  const [type, setType] = useState('all')
  const queue = useApiData('/api/review', token)
  const flags = useApiData('/api/flags', token)
  const pendingSolutions = useApiData('/api/solutions/pending', token)
  const vocab = useVocabulary(token)
  const data = queue.data
  const suggestions = flags.data
  if (!data || !suggestions || !pendingSolutions.data) return <LoadState loading={queue.loading || flags.loading || pendingSolutions.loading} error={queue.error || flags.error || pendingSolutions.error} />
  const solutions = pendingSolutions.data.items
  const topics = data.topics || []
  const problemSuggestions = suggestions.filter((flag) => flag.targetType === 'problem')
  const lessonSuggestions = suggestions.filter((flag) => flag.targetType === 'theory')
  const counts = {
    all: data.submissions.length + data.folders.length + topics.length + suggestions.length + solutions.length,
    problems: data.submissions.length + problemSuggestions.length + solutions.length,
    theory: lessonSuggestions.length,
    topics: topics.length,
    folders: data.folders.length,
  }
  const show = (section) => type === 'all' || type === section
  const shownSuggestions = type === 'all' ? suggestions : type === 'problems' ? problemSuggestions : type === 'theory' ? lessonSuggestions : []
  return (
    <div className="flex flex-col gap-10">
      <Segmented label="Tipo" value={type} onChange={setType} options={[
        { value: 'all', label: `Todo (${counts.all})` },
        { value: 'problems', label: `Problemas (${counts.problems})` },
        { value: 'theory', label: `Teoría (${counts.theory})` },
        { value: 'topics', label: `Temas (${counts.topics})` },
        { value: 'folders', label: `Carpetas (${counts.folders})` },
      ]} />
      {counts[type] === 0 && <PanelNotice kicker="Al día" text="No hay nada esperando revisión aquí." />}
      {show('problems') && data.submissions.length > 0 && (
        <section aria-labelledby="envios-titulo" className="flex max-w-[840px] flex-col gap-4">
          <h2 id="envios-titulo" className="tp-section-title">Problemas propuestos ({data.submissions.length})</h2>
          {data.submissions.map((item) => <SubmissionCard key={item.id} item={item} token={token} vocab={vocab} onDone={queue.reload} />)}
        </section>
      )}
      {show('problems') && solutions.length > 0 && (
        <section aria-labelledby="soluciones-titulo" className="flex flex-col gap-4">
          <h2 id="soluciones-titulo" className="tp-section-title">Soluciones propuestas ({solutions.length})</h2>
          <div className="grid gap-5 lg:grid-cols-2">{solutions.map((item) => <SolutionCard key={item.id} item={item} token={token} onDone={pendingSolutions.reload} />)}</div>
        </section>
      )}
      {shownSuggestions.length > 0 && (
        <section aria-labelledby="sugerencias-titulo" className="flex flex-col gap-4">
          <h2 id="sugerencias-titulo" className="tp-section-title">Sugerencias ({shownSuggestions.length})</h2>
          <div className="grid gap-5 lg:grid-cols-2">{shownSuggestions.map((flag) => <SuggestionCard key={flag.id} flag={flag} token={token} onDone={flags.reload} />)}</div>
        </section>
      )}
      {show('topics') && topics.length > 0 && (
        <section aria-labelledby="temas-titulo" className="flex flex-col gap-4">
          <h2 id="temas-titulo" className="tp-section-title">Temas propuestos ({topics.length})</h2>
          <div className="grid gap-5 lg:grid-cols-2">{topics.map((topic) => <TopicCard key={topic.id} topic={topic} token={token} topics={vocab.topics} onDone={() => { queue.reload(); vocab.reload() }} />)}</div>
        </section>
      )}
      {show('folders') && data.folders.length > 0 && (
        <section aria-labelledby="carpetas-titulo" className="flex flex-col gap-4">
          <h2 id="carpetas-titulo" className="tp-section-title">Carpetas de examen ({data.folders.length})</h2>
          <div className="grid gap-5 lg:grid-cols-2">{data.folders.map((folder) => <FolderCard key={folder.id} folder={folder} token={token} onDone={queue.reload} />)}</div>
        </section>
      )}
    </div>
  )
}
