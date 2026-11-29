export default function ExamTitleField({ value, number, onChange }) {
  return <label className="flex flex-col gap-2 text-sm font-bold">
    Título (opcional)
    <input value={value || ''} onChange={(event) => onChange(event.target.value)} maxLength={200}
      placeholder={number ? `Por defecto: Problema ${number}` : 'Por defecto: Problema'} className="tp-input font-normal" />
  </label>
}
