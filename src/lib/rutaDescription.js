// The description to show for a ruta: only what a person wrote. The content
// importer (server/src/data/mvpManifest.js) stores a template sentence in
// rutas without a description of their own; that sentence is never shown.
const TEMPLATE = /^Recorre las lecciones disponibles de .+\. Los tramos pendientes están indicados como Próximamente\.$/s

export function rutaDescription(ruta) {
  const text = ruta?.description?.trim() ?? ''
  return TEMPLATE.test(text) ? '' : text
}
