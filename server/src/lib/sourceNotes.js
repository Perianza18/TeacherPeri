// A source note says something about where a problem comes from, for example
// «La hoja oficial de respuestas no marca ninguna opción para este problema.».
// It is not a solution: it lives in Problem.sourceNote and the problem page
// shows it under the statement, never as «Ver solución razonada».
//
// Older exam imports put such a note in `solution` as one line that starts
// with «Nota:». This returns the note's text (without «Nota:») when the whole
// solution is only that, and null otherwise.
export function noteOnlySolution(solution) {
  const match = /^Nota:[ \t]*([^\n]+)$/.exec(String(solution ?? '').trim())
  return match ? match[1].trim() : null
}
