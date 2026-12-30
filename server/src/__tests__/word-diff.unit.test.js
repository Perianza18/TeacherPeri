import { describe, it, expect } from 'vitest'
import { wordDiff } from '../../../src/lib/wordDiff.js'

describe('wordDiff (Revisión: edición de una solución)', () => {
  it('marca lo que se quitó y lo que se agregó, palabra por palabra', () => {
    expect(wordDiff('así que dos $x^2$', 'por lo tanto dos $x^{2}$')).toEqual([
      { type: 'removed', text: 'así que ' },
      { type: 'added', text: 'por lo tanto ' },
      { type: 'same', text: 'dos ' },
      { type: 'removed', text: '$x^2$' },
      { type: 'added', text: '$x^{2}$' },
    ])
  })

  it('textos iguales no tienen cambios; textos enormes no se comparan', () => {
    expect(wordDiff('igual', 'igual')).toEqual([{ type: 'same', text: 'igual' }])
    expect(wordDiff('a '.repeat(3000), 'b')).toBeNull()
  })
})
