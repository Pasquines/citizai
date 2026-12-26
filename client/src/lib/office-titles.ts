// Spanish names for the office titles the officials lookup receives in English (from the House Clerk,
// the Senate, Wikidata and DC's sources). Titles it doesn't recognize are shown as they came.

const PLACES_ES: Record<string, string> = {
  "Puerto Rico": "Puerto Rico",
  "Guam": "Guam",
  "the United States Virgin Islands": "las Islas Vírgenes de EE. UU.",
  "the U.S. Virgin Islands": "las Islas Vírgenes de EE. UU.",
  "the Virgin Islands": "las Islas Vírgenes",
  "American Samoa": "Samoa Estadounidense",
  "the Northern Mariana Islands": "las Islas Marianas del Norte",
  "Maryland": "Maryland",
  "Virginia": "Virginia",
  "the District of Columbia": "el Distrito de Columbia",
}
const place = (name: string) => PLACES_ES[name.trim()] ?? name.trim()
/** "de" + place, contracting "de el" to "del". */
const of = (name: string) => { const p = place(name); return p.startsWith("el ") ? `del ${p.slice(3)}` : `de ${p}` }
const MONTHS_ES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

/** "Jan. 2, 2027" → "2 de enero de 2027" */
function dateEs(text: string): string {
  const m = text.match(/^([A-Z][a-z]{2})[a-z]*\.? (\d{1,2}), (\d{4})$/)
  const month = m ? MONTHS_EN.indexOf(m[1]) : -1
  return m && month >= 0 ? `${Number(m[2])} de ${MONTHS_ES[month]} de ${m[3]}` : text
}

export function spanishOffice(title: string): string {
  const t = title.trim()
  if (t === "US Senator") return "Senador(a) de EE. UU."
  let m = t.match(/^US Representative, (\d+)(?:st|nd|rd|th) District$/)
  if (m) return `Representante de EE. UU., distrito ${Number(m[1])}`
  if (t === "US Representative, At Large") return "Representante de EE. UU., distrito único"
  if (/^US House (Delegate)$/.test(t)) return "Delegado(a) en la Cámara de EE. UU."
  if (/^US House Resident Commissioner$/.test(t)) return "Comisionado(a) Residente en Washington"
  m = t.match(/^Governor of (.+)$/)
  if (m) return `Gobernador(a) ${of(m[1])}`
  m = t.match(/^Mayor of (.+)$/)
  if (m) return `Alcalde(sa) ${of(m[1])}`
  m = t.match(/^Mayor-elect, takes office (.+)$/)
  if (m) return `Alcalde(sa) electo(a); asume el ${dateEs(m[1])}`
  m = t.match(/^Governor-elect, takes office (.+)$/)
  if (m) return `Gobernador(a) electo(a); asume el ${dateEs(m[1])}`
  return t
}
