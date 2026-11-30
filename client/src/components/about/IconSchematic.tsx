import { useId, useState } from "react"

type Reading = "mark" | "a" | "i" | "person" | "compass" | "grid"

// The mark, rebuilt from the icon on a 990-unit square. One unit (165) is the
// width of the ring, the gap and the dot's radius; the cuts run at 45°.
const RING = "M194.6 888.4 A495 495 0 1 1 795.4 888.4 L677.2 770.2 A330 330 0 1 0 312.8 770.2 Z"
const POINT = "M495 822 L349 968 A495 495 0 0 0 641 968 Z"
const U = 165

const READINGS: Array<{ id: Reading; label: [string, string]; title: [string, string]; body: [string, string] }> = [
  {
    id: "mark",
    label: ["Mark", "Marca"],
    title: ["One shape, several readings", "Una forma, varias lecturas"],
    body: [
      "The Citizai mark is a ring, a dot and a point. Choose a reading to see what each part does.",
      "La marca de Citizai es un anillo, un punto y una punta. Elige una lectura para ver qué hace cada parte.",
    ],
  },
  {
    id: "a",
    label: ["A", "A"],
    title: ["An open A", "Una A abierta"],
    body: [
      "The arch and its two legs form an A that stays open at the base. Like the project: open source, with every item linked to where it came from.",
      "El arco y sus dos patas forman una A abierta en la base. Como el proyecto: código abierto y cada elemento enlazado a su fuente.",
    ],
  },
  {
    id: "i",
    label: ["i", "i"],
    title: ["An i inside the A", "Una i dentro de la A"],
    body: [
      "The dot and the point stack into an i, held inside the A. Together they spell AI, with the individual at the center: the technology organizes public information; you decide what to do with it.",
      "El punto y la punta forman una i dentro de la A. Juntas dicen IA, con la persona en el centro: la tecnología organiza la información pública; tú decides qué hacer con ella.",
    ],
  },
  {
    id: "person",
    label: ["Person", "Persona"],
    title: ["A person", "Una persona"],
    body: [
      "The dot is a head; the ring opens like arms. Citizai is built for people taking part in civic life, not for engagement metrics or keeping you scrolling.",
      "El punto es una cabeza; el anillo se abre como brazos. Citizai está hecho para personas que participan en la vida cívica, no para métricas de interacción ni para que sigas desplazándote.",
    ],
  },
  {
    id: "compass",
    label: ["Compass", "Brújula"],
    title: ["A compass", "Una brújula"],
    body: [
      "The ring is the bezel, the dot the pivot and the point the needle. It guides you to official sources and next steps. It points the way, never to a side.",
      "El anillo es el bisel, el punto el eje y la punta la aguja. Te guía hacia fuentes oficiales y próximos pasos. Señala el camino, nunca un bando.",
    ],
  },
  {
    id: "grid",
    label: ["Grid", "Retícula"],
    title: ["Built on one unit", "Construida con una sola medida"],
    body: [
      "Every stroke, gap and the dot's radius share one width: a sixth of the mark. The cuts run at 45°. Simple geometry, so it stays legible as a 16-pixel icon.",
      "Cada trazo, cada espacio y el radio del punto comparten una medida: un sexto de la marca. Los cortes van a 45°. Geometría simple para que se lea incluso como ícono de 16 píxeles.",
    ],
  },
]

function Callout({ x, y, tx, ty, text, anchor = "start" }: { x: number; y: number; tx: number; ty: number; text: string; anchor?: "start" | "end" | "middle" }) {
  return (
    <g className="icon-schematic-callout">
      <circle cx={x} cy={y} r="12" />
      <path d={`M${x} ${y} L${tx} ${ty}`} />
      <text x={tx + (anchor === "start" ? 14 : anchor === "end" ? -14 : 0)} y={ty + 12} textAnchor={anchor}>{text}</text>
    </g>
  )
}

export function IconSchematic({ language }: { language: "en" | "es" }) {
  const [reading, setReading] = useState<Reading>("mark")
  const id = useId()
  const pick = <T,>(pair: [T, T]) => (language === "es" ? pair[1] : pair[0])
  const current = READINGS.find(r => r.id === reading)!
  const lit = (part: "ring" | "dot" | "point") => ({
    mark: false,
    a: part === "ring",
    i: part === "dot" || part === "point",
    person: part === "dot" || part === "ring",
    compass: part === "point",
    grid: false,
  })[reading]

  return (
    <figure className="icon-schematic" data-reading={reading} aria-labelledby={`${id}-title`}>
      <svg viewBox="-150 -150 1290 1290" role="img" aria-labelledby={`${id}-svg-title ${id}-svg-desc`}>
        <title id={`${id}-svg-title`}>{language === "es" ? "Marca de Citizai: " : "Citizai mark: "}{pick(current.title)}</title>
        <desc id={`${id}-svg-desc`}>{pick(current.body)}</desc>
        {/* Construction layer */}
        <g className="icon-schematic-grid" aria-hidden="true">
          {Array.from({ length: 7 }, (_, n) => (
            <g key={n}>
              <path d={`M${n * U} 0 V990`} />
              <path d={`M0 ${n * U} H990`} />
            </g>
          ))}
          {[1, 2, 3].map(n => <circle key={n} cx="495" cy="495" r={n * U} />)}
          <path className="icon-schematic-diagonal" d="M495 588 L-60 1143 M495 588 L1050 1143 M495 822 L210 1107 M495 822 L780 1107" />
          <g className="icon-schematic-measure">
            <path d="M0 -60 H165 M0 -76 V-44 M165 -76 V-44" />
            <text x="82" y="-84" textAnchor="middle">1 {language === "es" ? "unidad" : "unit"}</text>
            <text x="1070" y="1080" textAnchor="middle">45°</text>
          </g>
        </g>

        {/* Compass ticks */}
        <g className="icon-schematic-ticks" aria-hidden="true">
          {[0, 90, 180, 270].map(angle => (
            <path key={angle} d="M495 -70 V-20" transform={`rotate(${angle} 495 495)`} />
          ))}
          <text x="495" y="-88" textAnchor="middle">N</text>
        </g>

        <path className={`icon-schematic-part${lit("ring") ? " is-lit" : ""}`} d={RING} />
        <circle className={`icon-schematic-part${lit("dot") ? " is-lit" : ""}`} cx="495" cy="495" r={U} />
        <path className={`icon-schematic-part${lit("point") ? " is-lit" : ""}`} d={POINT} />

        {/* Reading overlays */}
        <g className="icon-schematic-overlay" data-for="a" aria-hidden="true">
          <path d="M140 1020 L495 160 L850 1020 M300 640 H690" />
        </g>
        <g className="icon-schematic-overlay" data-for="i" aria-hidden="true">
          <Callout x={660} y={430} tx={1010} ty={300} text={language === "es" ? "punto" : "dot"} />
          <Callout x={560} y={905} tx={1010} ty={1010} text={language === "es" ? "trazo" : "stem"} />
        </g>
        <g className="icon-schematic-overlay" data-for="person" aria-hidden="true">
          <Callout x={330} y={430} tx={-20} ty={300} text={language === "es" ? "cabeza" : "head"} anchor="end" />
          <Callout x={110} y={780} tx={-20} ty={1010} text={language === "es" ? "brazos" : "arms"} anchor="end" />
        </g>
        <g className="icon-schematic-overlay" data-for="compass" aria-hidden="true">
          <Callout x={160} y={300} tx={-20} ty={120} text={language === "es" ? "bisel" : "bezel"} anchor="end" />
          <Callout x={495} y={495} tx={1010} ty={300} text={language === "es" ? "eje" : "pivot"} />
          <Callout x={495} y={930} tx={1010} ty={1010} text={language === "es" ? "aguja" : "needle"} />
        </g>
      </svg>

      <figcaption>
        <div className="icon-schematic-tabs" role="group" aria-label={language === "es" ? "Lecturas de la marca" : "Readings of the mark"}>
          {READINGS.map(r => (
            <button key={r.id} type="button" aria-pressed={reading === r.id} onClick={() => setReading(r.id)}>
              {pick(r.label)}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <h2 id={`${id}-title`} className="icon-schematic-title">{pick(current.title)}</h2>
          <p id={`${id}-body`} className="icon-schematic-body">{pick(current.body)}</p>
        </div>
      </figcaption>
    </figure>
  )
}
