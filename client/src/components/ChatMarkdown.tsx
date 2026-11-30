import { Fragment, type ReactNode } from "react"

/**
 * Renders the small Markdown subset AI answers use — paragraphs, lists, headings,
 * **bold**, *italic*, `code`, [links](https://…) and bare URLs — as React elements.
 * No HTML is injected, and only http(s) and mailto links become anchors.
 */

const INLINE = /(\*\*[^*]+\*\*|__[^_]+__|\*[^*\s][^*]*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\)|https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])/g

function safeHref(href: string) {
  return /^(https?:\/\/|mailto:)/i.test(href) ? href : null
}

function link(href: string, label: ReactNode, key: number) {
  return (
    <a key={key} href={href} target="_blank" rel="noopener noreferrer" className="citizai-wipe-link font-medium text-[#0A3161] underline-offset-2 dark:text-[#8fb0e0]">
      {label}
    </a>
  )
}

export function renderInline(text: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  let key = 0
  for (const match of text.matchAll(INLINE)) {
    const token = match[0]
    const index = match.index ?? 0
    if (index > last) out.push(text.slice(last, index))
    last = index + token.length
    if (token.startsWith("**") || token.startsWith("__")) out.push(<strong key={key++}>{renderInline(token.slice(2, -2))}</strong>)
    else if (token.startsWith("`")) out.push(<code key={key++} className="rounded bg-muted px-1 py-0.5 text-[0.85em]">{token.slice(1, -1)}</code>)
    else if (token.startsWith("[")) {
      const [, label, href] = token.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/) ?? []
      const safe = href && safeHref(href)
      out.push(safe ? link(safe, renderInline(label), key++) : label ?? token)
    } else if (token.startsWith("*")) out.push(<em key={key++}>{renderInline(token.slice(1, -1))}</em>)
    else out.push(link(token, token, key++))
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

type Block = { kind: "p" | "ul" | "ol" | "h"; lines: string[] }

function blocks(text: string): Block[] {
  const result: Block[] = []
  let current: Block | null = null
  for (const raw of text.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trimEnd()
    const bullet = line.match(/^\s*[-*•]\s+(.*)$/)
    const numbered = line.match(/^\s*\d+[.)]\s+(.*)$/)
    const heading = line.match(/^\s*#{1,6}\s+(.*)$/)
    if (!line.trim()) { current = null; continue }
    if (heading) { result.push({ kind: "h", lines: [heading[1]] }); current = null; continue }
    const kind = bullet ? "ul" : numbered ? "ol" : "p"
    const content = bullet?.[1] ?? numbered?.[1] ?? line.trim()
    if (current && current.kind === kind) current.lines.push(content)
    else { current = { kind, lines: [content] }; result.push(current) }
  }
  return result
}

export function ChatMarkdown({ text }: { text: string }) {
  return (
    <div className="space-y-2">
      {blocks(text).map((block, i) => {
        if (block.kind === "h") return <p key={i} className="font-semibold">{renderInline(block.lines[0])}</p>
        if (block.kind === "ul") return <ul key={i} className="list-disc space-y-1 pl-5">{block.lines.map((l, j) => <li key={j}>{renderInline(l)}</li>)}</ul>
        if (block.kind === "ol") return <ol key={i} className="list-decimal space-y-1 pl-5">{block.lines.map((l, j) => <li key={j}>{renderInline(l)}</li>)}</ol>
        return <p key={i}>{block.lines.map((l, j) => <Fragment key={j}>{j > 0 && <br />}{renderInline(l)}</Fragment>)}</p>
      })}
    </div>
  )
}
