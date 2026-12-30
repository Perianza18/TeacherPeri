import ExamTitleField from './ExamTitleField'
import ProposalTextField from './ProposalTextField'
import { useEffect, useRef, useState } from 'react'
import { apiFetch } from '../../lib/api'
import VocabularyPicker from './VocabularyPicker'
import ExamFolderPicker from './ExamFolderPicker'
import ImagesField from '../images/ImagesField'
import StepNumber from './StepNumber'
import ConfirmSubmit from '../ConfirmSubmit'
import { byPlacement } from '../../lib/images'

// The form to propose a problem or change one of yours. `initial` is a
// proposal ({ enunciado, topics, tags, isExam, examFolder, problemNumber });
// `problemId` switches it to editing. `onSaved` receives the server's view.
export default function ProblemSubmissionForm({ token, initial, problemId = null, isLive = false, onSaved, onCancel }) {
  const [form, setForm] = useState(() => ({
    ...initial,
    solution: initial.solution ?? '',
    problemNumber: initial.problemNumber ?? '',
    images: byPlacement(initial.images, 'statement'),
    solutionImages: byPlacement(initial.images, 'solution'),
  }))
  const [showSolution, setShowSolution] = useState(() => Boolean(form.solution || form.solutionImages.length))
  const [uploading, setUploading] = useState(false)
  const [data, setData] = useState({ topics: [], tags: [], folders: [], error: null, loaded: false })
  const [confirming, setConfirming] = useState(false)
  const [problems, setProblems] = useState(null) // { error, checks }
  const submitRef = useRef(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([apiFetch('/api/submissions/topics', { token }), apiFetch('/api/tags'), apiFetch('/api/submissions/folders', { token })])
      .then(([topics, tags, folders]) => { if (!cancelled) setData({ topics, tags, folders, error: null, loaded: true }) })
      .catch((error) => { if (!cancelled) setData((current) => ({ ...current, error: error.message, loaded: true })) })
    return () => { cancelled = true }
  }, [token])

  const set = (field, value) => setForm((current) => ({ ...current, [field]: value }))

  const removeSolution = () => {
    setForm((current) => ({ ...current, solution: '', solutionImages: [] }))
    setShowSolution(false)
  }

  // A proposed tema stays in review; only its author sees it until then.
  const createTopic = async (name, parent) => {
    const topic = await apiFetch('/api/submissions/topics', { method: 'POST', token, body: { name, parent } })
    setData((current) => ({ ...current, topics: [...current.topics, topic] }))
    return topic
  }

  // «Enviar» only opens the confirmation step; «Confirmar envío» sends.
  const submit = (event) => {
    event.preventDefault()
    if (uploading) return
    setProblems(null)
    setConfirming(true)
  }

  const send = async () => {
    setProblems(null)
    const body = {
      enunciado: form.enunciado,
      solution: form.solution,
      topics: form.topics,
      tags: form.tags,
      isExam: form.isExam,
      title: form.isExam ? form.title : undefined,
      examFolder: form.isExam ? form.examFolder : null,
      problemNumber: form.isExam && form.problemNumber !== '' ? Number(form.problemNumber) : null,
      images: [...form.images, ...form.solutionImages].map(({ image, alt, placement }) => ({ image, alt, placement })),
      includesSolutionImages: true,
    }
    try {
      const saved = await apiFetch(problemId ? `/api/submissions/mine/${problemId}` : '/api/submissions', { method: problemId ? 'PUT' : 'POST', token, body })
      onSaved(saved)
    } catch (error) {
      setProblems({ error: error.message, checks: error.data?.checks?.filter((check) => check.level === 'error') || [] })
      throw error
    }
  }

  if (data.loaded && data.error) return <p role="alert" className="tp-card-soft bg-tp-surface p-5 text-red-700">No fue posible cargar el formulario: {data.error}</p>

  return (
    <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
      <fieldset disabled={confirming} className="tp-locked flex min-w-0 flex-col gap-6">
        {isLive && (
          <p className="tp-card-quiet bg-tp-sky-soft p-4 text-sm leading-6">
            Este problema ya está publicado. Tus cambios quedarán en revisión y, mientras tanto, se seguirá mostrando la versión aprobada.
          </p>
        )}

        <ProposalTextField label="Enunciado" step={<StepNumber n={1} />} value={form.enunciado} onChange={(value) => set('enunciado', value)} />

        <ImagesField
          value={form.images} onChange={(images) => set('images', images)} token={token} step={2}
          otherImageCount={form.solutionImages.length} disabled={uploading} onUploading={setUploading}
        />

        <div className="tp-card-quiet bg-tp-surface p-4 sm:p-5">
          {!showSolution ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-sm font-bold text-tp-ink"><StepNumber n={3} />Solución o respuesta <span className="font-semibold text-tp-ink-soft">(opcional)</span></p>
              <button type="button" onClick={() => setShowSolution(true)} className="tp-button gap-1.5 bg-tp-mint-soft px-3 text-sm font-extrabold"><span aria-hidden="true" className="text-lg leading-none">+</span>Agregar solución</button>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <ProposalTextField label="Solución o respuesta (opcional)" step={<StepNumber n={3} />} solution value={form.solution} onChange={(value) => set('solution', value)} />
              <ImagesField
                value={form.solutionImages} onChange={(images) => set('solutionImages', images)} token={token}
                placement="solution" otherImageCount={form.images.length} disabled={uploading} onUploading={setUploading}
              />
              <button type="button" onClick={removeSolution} disabled={uploading} className="min-h-11 self-start font-semibold text-tp-ink underline">Quitar solución</button>
            </div>
          )}
        </div>

        <VocabularyPicker
          topics={data.topics}
          tags={data.tags}
          value={{ topics: form.topics, tags: form.tags }}
          onChange={(next) => setForm((current) => ({ ...current, ...next }))}
          onCreateTopic={createTopic}
          firstStep={4}
        />

        <div className="flex flex-col gap-3">
          <label className="inline-flex min-h-11 items-center gap-3 text-sm font-bold text-tp-ink">
            <input type="checkbox" checked={form.isExam} onChange={(event) => set('isExam', event.target.checked)} className="h-5 w-5 accent-tp-violet" />
            Es un problema de examen
          </label>
          {form.isExam && (
            <>
              <ExamFolderPicker
                token={token}
                folders={data.folders}
                value={form.examFolder}
                onChange={(folderId) => set('examFolder', folderId)}
                onFolderCreated={(folder) => setData((current) => ({ ...current, folders: [...current.folders, folder] }))}
              />
              <label className="max-w-xs text-sm font-semibold text-tp-ink">
                Número de problema (opcional)
                <input type="number" min={1} max={999} inputMode="numeric" value={form.problemNumber} onChange={(event) => set('problemNumber', event.target.value)} className="tp-input mt-1 font-normal" />
              </label>
              <ExamTitleField value={form.title} number={form.problemNumber} onChange={(value) => set('title', value)} />
            </>
          )}
        </div>
      </fieldset>

      {problems && (
        <div role="alert" className="tp-card-quiet bg-tp-orange-soft p-4 text-sm leading-6">
          <p className="font-bold">{problems.checks.length > 1 ? 'Corrige estos puntos antes de enviar:' : problems.error}</p>
          {problems.checks.length > 1 && <ul className="mt-2 list-disc pl-5">{problems.checks.map((check) => <li key={`${check.code}-${check.message}`}>{check.message}</li>)}</ul>}
        </div>
      )}

      {confirming
        ? <ConfirmSubmit onConfirm={send} onCancel={() => setConfirming(false)} returnFocusRef={submitRef} />
        : (
          <div className="flex flex-wrap items-center gap-3">
            <button ref={submitRef} type="submit" disabled={!data.loaded || uploading} className="tp-button bg-tp-ink px-5 font-black text-white disabled:opacity-60">
              {problemId ? (isLive ? 'Enviar cambios a revisión' : 'Guardar y enviar a revisión') : 'Enviar a revisión'}
            </button>
            {onCancel && <button type="button" onClick={onCancel} className="min-h-11 px-2 font-semibold text-tp-ink-soft underline underline-offset-2">Cancelar</button>}
          </div>
        )}
    </form>
  )
}
