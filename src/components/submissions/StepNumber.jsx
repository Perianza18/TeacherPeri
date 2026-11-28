// The numbered yellow circle before each step of «Proponer un problema».
export default function StepNumber({ n }) {
  return <span aria-hidden="true" className="grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 border-tp-ink bg-tp-yellow text-xs font-black text-tp-ink">{n}</span>
}
