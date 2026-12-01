import { useEffect, useId, useRef, useState } from "react"
import { Pause, Play } from "lucide-react"

type Reading = "mark" | "c" | "a" | "i" | "person" | "compass"
type Part = "ring" | "dot" | "point" | "space"

// The mark, rebuilt from the icon on a 990-unit square. One unit (165) is the
// width of the ring, the gap and the dot's radius; the cuts run at 45°.
const RING = "M194.6 888.4 A495 495 0 1 1 795.4 888.4 L677.2 770.2 A330 330 0 1 0 312.8 770.2 Z"
const POINT = "M495 822 L349 968 A495 495 0 0 0 641 968 Z"
// The white space between the parts: a round head over open arms and legs.
const SPACE = "M312.8 770.2 A330 330 0 1 1 677.2 770.2 L795.4 888.4 A495 495 0 0 1 641 968 L495 822 L349 968 A495 495 0 0 1 194.6 888.4 Z M495 330 A165 165 0 1 0 495 660 A165 165 0 1 0 495 330 Z"
const U = 165
const ROTATE_MS = 6500

const READINGS: Array<{ id: Reading; parts: Part[]; label: [string, string]; title: [string, string]; body: [string, string] }> = [
  {
    id: "mark",
    parts: [],
    label: ["Mark", "Marca"],
    title: ["One mark, built on one unit", "Una marca, construida con una sola medida"],
    body: [
      "A ring, a dot and a point. Every stroke, every gap and the dot share one width, a sixth of the mark, and the cuts run at 45°. Like Citizai itself: a few simple, consistent pieces that stay clear at any size.",
      "Un anillo, un punto y una punta. Cada trazo, cada espacio y el punto comparten una medida, un sexto de la marca, y los cortes van a 45°. Como Citizai: pocas piezas, simples y coherentes, que se leen claras a cualquier tamaño.",
    ],
  },
  {
    id: "c",
    parts: ["ring"],
    label: ["C", "C"],
    title: ["C for Citizai, and for citizen", "C de Citizai y de ciudadanía"],
    body: [
      "The outer ring is a C. It gathers public meetings, bills, deadlines and news into one calm place, and stays open at the base: information comes in from official sources and goes out to people, not into a closed feed.",
      "El anillo exterior es una C. Reúne reuniones públicas, proyectos de ley, fechas límite y noticias en un solo lugar tranquilo, y queda abierto en la base: la información entra desde fuentes oficiales y sale hacia la gente, no a un feed cerrado.",
    ],
  },
  {
    id: "a",
    parts: ["point"],
    label: ["A", "A"],
    title: ["An A, for the AI behind it", "Una A, por la IA que lo hace posible"],
    body: [
      "The 45° cuts rise and meet under the dot to form an A. With the i, it spells AI: Citizai uses it to read public documents, put them in a consistent format and sort what matters to your place. It doesn't write the news or try to persuade anyone.",
      "Los cortes a 45° suben y se unen bajo el punto para formar una A. Con la i, dice IA: Citizai la usa para leer documentos públicos, darles un formato coherente y separar lo que importa en tu lugar. No escribe noticias ni intenta persuadir a nadie.",
    ],
  },
  {
    id: "i",
    parts: ["dot", "point"],
    label: ["i", "i"],
    title: ["An i, for information", "Una i, de información"],
    body: [
      "The dot and the point stack into an i inside the A. It stands for the information at the core of the platform, and every item in Citizai links back to the official source so you can check it yourself.",
      "El punto y la punta forman una i dentro de la A. Representa la información en el centro de la plataforma, y cada elemento en Citizai enlaza a su fuente oficial para que puedas comprobarlo.",
    ],
  },
  {
    id: "person",
    parts: ["space"],
    label: ["Person", "Persona"],
    title: ["In the white space, a person: you", "En el espacio en blanco, una persona: tú"],
    body: [
      "The space between the shapes is a person, arms open, held inside the C. Citizai is built around you: it shapes what you see by your place and the topics you choose, in your language, without tracking your behavior or chasing engagement.",
      "El espacio entre las formas es una persona con los brazos abiertos, dentro de la C. Citizai gira en torno a ti: organiza lo que ves según tu lugar y los temas que eliges, en tu idioma, sin rastrear tu comportamiento ni perseguir la interacción.",
    ],
  },
  {
    id: "compass",
    parts: ["ring", "dot", "point"],
    label: ["Compass", "Brújula"],
    title: ["A compass for civic life", "Una brújula para la vida cívica"],
    body: [
      "The ring is the bezel, the dot the pivot and the point the needle. The calendar, Laws & cases and the civic tools point you to the next step, whether a hearing, a deadline or a comment period, and to the official source. It shows the way, never a side.",
      "El anillo es el bisel, el punto el eje y la punta la aguja. El calendario, Leyes y casos y las herramientas cívicas te llevan al próximo paso, sea una vista pública, una fecha límite o un periodo de comentarios, y a la fuente oficial. Muestra el camino, nunca un bando.",
    ],
  },
]

function Callout({ x, y, tx, ty, text, anchor = "start" }: { x: number; y: number; tx: number; ty: number; text: string; anchor?: "start" | "end" }) {
  return (
    <g className="icon-schematic-callout">
      <circle cx={x} cy={y} r="12" />
      <path d={`M${x} ${y} L${tx} ${ty}`} />
      <text x={tx + (anchor === "start" ? 14 : -14)} y={ty + 12} textAnchor={anchor}>{text}</text>
    </g>
  )
}

function prefersReducedMotion() {
  if (typeof window === "undefined") return true
  return document.documentElement.dataset.reduceMotion === "true" ||
    !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
}

export function IconSchematic({ language }: { language: "en" | "es" }) {
  const [reading, setReading] = useState<Reading>("mark")
  // Rotates through the readings slowly until the reader picks one or pauses.
  const [paused, setPaused] = useState(false)
  const [reduced, setReduced] = useState(prefersReducedMotion)
  const playing = !paused && !reduced
  const [hovered, setHovered] = useState(false)
  const figureRef = useRef<HTMLElement>(null)
  const id = useId()
  const es = language === "es"
  const pick = <T,>(pair: [T, T]) => (es ? pair[1] : pair[0])
  const current = READINGS.find(r => r.id === reading)!

  // Follow the reduced-motion setting live (it can load after this mounts).
  useEffect(() => {
    const update = () => setReduced(prefersReducedMotion())
    const observer = new MutationObserver(update)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-reduce-motion"] })
    const query = window.matchMedia?.("(prefers-reduced-motion: reduce)")
    query?.addEventListener?.("change", update)
    update()
    return () => { observer.disconnect(); query?.removeEventListener?.("change", update) }
  }, [])

  useEffect(() => {
    if (!playing || hovered) return
    const timer = window.setTimeout(() => {
      const index = READINGS.findIndex(r => r.id === reading)
      setReading(READINGS[(index + 1) % READINGS.length].id)
    }, ROTATE_MS)
    return () => window.clearTimeout(timer)
  }, [playing, hovered, reading])

  const lit = (part: Part) => current.parts.includes(part)

  return (
    <figure
      ref={figureRef}
      className="icon-schematic"
      data-reading={reading}
      aria-labelledby={`${id}-title`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={(e) => { if (!figureRef.current?.contains(e.relatedTarget as Node)) setHovered(false) }}
    >
      <svg viewBox="-150 -150 1290 1290" role="img" aria-labelledby={`${id}-svg-title ${id}-svg-desc`}>
        <title id={`${id}-svg-title`}>{es ? "Marca de Citizai: " : "Citizai mark: "}{pick(current.title)}</title>
        <desc id={`${id}-svg-desc`}>{pick(current.body)}</desc>

        {/* Construction grid, always shown */}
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
            <text x="82" y="-84" textAnchor="middle">1 {es ? "unidad" : "unit"}</text>
            <text x="1070" y="1080" textAnchor="middle">45°</text>
          </g>
        </g>

        <g className="icon-schematic-overlay" data-for="compass" aria-hidden="true">
          {[0, 90, 180, 270].map(angle => (
            <path key={angle} className="icon-schematic-tick" d="M495 -70 V-20" transform={`rotate(${angle} 495 495)`} />
          ))}
          <text className="icon-schematic-north" x="495" y="-88" textAnchor="middle">N</text>
        </g>

        <path data-part="space" fillRule="evenodd" className={`icon-schematic-space${lit("space") ? " is-lit" : ""}`} d={SPACE} />
        <path data-part="ring" className={`icon-schematic-part${lit("ring") ? " is-lit" : ""}`} d={RING} />
        <circle data-part="dot" className={`icon-schematic-part${lit("dot") ? " is-lit" : ""}`} cx="495" cy="495" r={U} />
        <path data-part="point" className={`icon-schematic-part${lit("point") ? " is-lit" : ""}`} d={POINT} />

        {/* Reading overlays */}
        <g className="icon-schematic-overlay" data-for="c" aria-hidden="true">
          <Callout x={160} y={300} tx={-20} ty={120} text="C" anchor="end" />
        </g>
        <g className="icon-schematic-overlay" data-for="a" aria-hidden="true">
          <path className="icon-schematic-guide" d="M194.6 888.4 L495 588 L795.4 888.4" />
          <Callout x={495} y={905} tx={1010} ty={1010} text="A" />
        </g>
        <g className="icon-schematic-overlay" data-for="i" aria-hidden="true">
          <Callout x={660} y={430} tx={1010} ty={300} text={es ? "punto" : "dot"} />
          <Callout x={560} y={905} tx={1010} ty={1010} text={es ? "trazo" : "stem"} />
        </g>
        <g className="icon-schematic-overlay" data-for="person" aria-hidden="true">
          <Callout x={250} y={420} tx={-20} ty={300} text={es ? "cabeza" : "head"} anchor="end" />
          <Callout x={290} y={880} tx={-20} ty={1010} text={es ? "brazos" : "arms"} anchor="end" />
        </g>
        <g className="icon-schematic-overlay" data-for="compass" aria-hidden="true">
          <Callout x={160} y={300} tx={-20} ty={120} text={es ? "bisel" : "bezel"} anchor="end" />
          <Callout x={495} y={495} tx={1010} ty={300} text={es ? "eje" : "pivot"} />
          <Callout x={495} y={930} tx={1010} ty={1010} text={es ? "aguja" : "needle"} />
        </g>
      </svg>

      <figcaption>
        <div className="icon-schematic-controls">
          <div className="icon-schematic-tabs" role="group" aria-label={es ? "Lecturas de la marca" : "Readings of the mark"}>
            {READINGS.map(r => (
              <button key={r.id} type="button" aria-pressed={reading === r.id} onClick={() => { setPaused(true); setReading(r.id) }}>
                {pick(r.label)}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="icon-schematic-play"
            onClick={() => setPaused(p => !p)}
            hidden={reduced}
            aria-label={playing ? (es ? "Pausar la rotación" : "Pause rotation") : (es ? "Reanudar la rotación" : "Play rotation")}
          >
            {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          </button>
        </div>
        {/* Announce changes only when the reader chose them, not on every automatic turn. */}
        <div aria-live={playing ? "off" : "polite"} className="icon-schematic-text" key={reading}>
          <h2 id={`${id}-title`} className="icon-schematic-title">{pick(current.title)}</h2>
          <p className="icon-schematic-body">{pick(current.body)}</p>
        </div>
      </figcaption>
    </figure>
  )
}
