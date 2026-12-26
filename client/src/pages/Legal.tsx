import { useEffect } from "react"
import { Link } from "wouter"
import { useAuthLanguage } from "@/components/auth/auth-language"
import { SiteHeader } from "@/components/SiteHeader"
import { SiteFooter } from "@/components/SiteFooter"
import { introItem } from "@/lib/page-motion"
import { LEGAL, LEGAL_EFFECTIVE_DATE, inlineParts, type LegalKind } from "@/content/legal"
import "./about.css"
import "./legal.css"

function Inline({ text }: { text: string }) {
  return (
    <>
      {inlineParts(text).map((part, i) => {
        if (!part.href) return <span key={i}>{part.text}</span>
        if (part.href.startsWith("/")) return <Link key={i} href={part.href}>{part.text}</Link>
        const external = part.href.startsWith("http")
        return (
          <a key={i} href={part.href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
            {part.text}
          </a>
        )
      })}
    </>
  )
}

/** /privacy and /terms, in the About page's style, following the site language. */
export default function Legal({ kind }: { kind: LegalKind }) {
  const language = useAuthLanguage()
  const es = language === "es"
  const doc = LEGAL[kind][es ? "es" : "en"]
  const other = kind === "privacy" ? "terms" : "privacy"
  const effective = new Intl.DateTimeFormat(es ? "es" : "en-US", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${LEGAL_EFFECTIVE_DATE}T12:00:00Z`))

  useEffect(() => {
    const previous = document.documentElement.lang
    document.documentElement.lang = language
    return () => { document.documentElement.lang = previous }
  }, [language])

  let tableIndex = 0
  // A table is named by the section heading above it.
  const headingBefore = (index: number) =>
    [...doc.blocks.slice(0, index)].reverse().find((block): block is { h: string } => "h" in block)?.h
  return (
    <div className="about-page about-story legal-page" lang={language}>
      <a className="about-skip" href="#legal-main">{es ? "Saltar al contenido" : "Skip to content"}</a>
      <SiteHeader />
      <main id="legal-main" className="about-main legal-main" tabIndex={-1}>
        <article aria-labelledby="legal-title">
          <header className="legal-intro">
            <p className="about-eyebrow" {...introItem(0)}>Citizai</p>
            <h1 id="legal-title" {...introItem(1)}>{doc.title}</h1>
            <p className="legal-effective" {...introItem(2)}>
              {es ? `Vigente desde el ${effective}` : `Effective ${effective}`}
            </p>
          </header>
          <div className="legal-body" {...introItem(3)}>
            {doc.blocks.map((block, i) => {
              if ("h" in block) return <h2 key={i}>{block.h}</h2>
              if ("p" in block) return <p key={i}><Inline text={block.p} /></p>
              if ("ul" in block) return <ul key={i}>{block.ul.map((item, j) => <li key={j}><Inline text={item} /></li>)}</ul>
              const id = `legal-table-${tableIndex++}`
              return (
                <div key={i} className="legal-table-wrap" role="region" aria-labelledby={id} tabIndex={0}>
                  <table>
                    <caption id={id} className="sr-only">{headingBefore(i)}</caption>
                    <thead><tr>{block.table.head.map(cell => <th key={cell} scope="col">{cell}</th>)}</tr></thead>
                    <tbody>
                      {block.table.rows.map((row, r) => (
                        <tr key={r}>
                          {row.map((cell, c) => c === 0
                            ? <th key={c} scope="row"><Inline text={cell} /></th>
                            : <td key={c} data-label={block.table.head[c]}><Inline text={cell} /></td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            })}
          </div>
          <nav className="legal-other" aria-label={es ? "Documentos legales" : "Legal documents"}>
            <Link href={`/${other}`}>{LEGAL[other][es ? "es" : "en"].title}</Link>
          </nav>
        </article>
      </main>
      <SiteFooter />
    </div>
  )
}
