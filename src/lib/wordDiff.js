// Word-level difference between two texts, for Revisión («Edición» of a
// community solution). Returns [{ type: 'same' | 'added' | 'removed', text }],
// or null when the texts are too long to compare quickly.

const MAX_TOKENS = 2400

export function wordDiff(before, after) {
  const a = String(before ?? '').split(/(\s+)/).filter(Boolean)
  const b = String(after ?? '').split(/(\s+)/).filter(Boolean)
  if (a.length > MAX_TOKENS || b.length > MAX_TOKENS) return null
  // Longest common subsequence, filled from the end.
  const width = b.length + 1
  const table = new Uint16Array((a.length + 1) * width)
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      table[i * width + j] = a[i] === b[j] ? table[(i + 1) * width + j + 1] + 1 : Math.max(table[(i + 1) * width + j], table[i * width + j + 1])
    }
  }
  const parts = []
  const push = (type, text) => {
    const last = parts[parts.length - 1]
    if (last?.type === type) last.text += text
    else parts.push({ type, text })
  }
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { push('same', a[i]); i += 1; j += 1 }
    else if (table[(i + 1) * width + j] >= table[i * width + j + 1]) { push('removed', a[i]); i += 1 }
    else { push('added', b[j]); j += 1 }
  }
  while (i < a.length) { push('removed', a[i]); i += 1 }
  while (j < b.length) { push('added', b[j]); j += 1 }
  return grouped(parts)
}

// A space shared between two changes belongs to the change: «así que» →
// «por lo tanto» reads as one replacement, not word-by-word confetti.
function grouped(parts) {
  const out = []
  let block = null
  const flush = () => {
    if (!block) return
    if (block.removed) out.push({ type: 'removed', text: block.removed })
    if (block.added) out.push({ type: 'added', text: block.added })
    block = null
  }
  parts.forEach((part, index) => {
    const between = part.type === 'same' && /^\s+$/.test(part.text) && block && parts[index + 1] && parts[index + 1].type !== 'same'
    if (part.type === 'same' && !between) {
      flush()
      out.push({ ...part })
      return
    }
    block ??= { removed: '', added: '' }
    if (between) { block.removed += part.text; block.added += part.text } else block[part.type] += part.text
  })
  flush()
  return out
}
