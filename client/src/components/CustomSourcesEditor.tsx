import { useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { ExternalLink, Loader2, Plus, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useInterfaceCopy } from "@/lib/interface-language"

type CustomSource = { name: string; url: string }
type Status = { kind: "idle" | "busy" } | { kind: "added"; name: string } | { kind: "no-feed"; url: string } | { kind: "error"; message: string }

const SUGGEST_TO = "context@pasquines.us"

async function call(method: string, url: string, body?: unknown) {
  const res = await fetch(url, {
    method, credentials: "include",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data?.error || "Something went wrong. Try again.")
  return data
}

/** Readers add any newsroom, blog or agency with a feed; sites without one become suggestions. */
export function CustomSourcesEditor({ userId, onChange }: { userId: string; onChange?: () => void }) {
  const ui = useInterfaceCopy()
  const queryClient = useQueryClient()
  const key = ["/api/user", userId, "custom-sources"]
  const { data: sources = [] } = useQuery<CustomSource[]>({
    queryKey: key,
    queryFn: () => call("GET", `/api/user/${userId}/custom-sources`),
  })
  const [address, setAddress] = useState("")
  const [status, setStatus] = useState<Status>({ kind: "idle" })

  const add = async () => {
    if (address.trim().length < 3) return
    setStatus({ kind: "busy" })
    try {
      const result = await call("POST", `/api/user/${userId}/custom-sources`, { url: address.trim() })
      if (result.status === "added") {
        queryClient.setQueryData(key, result.sources)
        onChange?.()
        setStatus({ kind: "added", name: result.source.name })
        setAddress("")
      } else {
        setStatus({ kind: "no-feed", url: result.url })
      }
    } catch (error) {
      setStatus({ kind: "error", message: error instanceof Error ? error.message : "Something went wrong." })
    }
  }

  const remove = async (url: string) => {
    try {
      const result = await call("DELETE", `/api/user/${userId}/custom-sources`, { url })
      queryClient.setQueryData(key, result.sources)
      onChange?.()
    } catch { /* leave the list as it was */ }
  }

  const suggestHref = (url: string) => `mailto:${SUGGEST_TO}?subject=${encodeURIComponent("Citizai source suggestion")}&body=${encodeURIComponent(`Please consider adding this source to Citizai:\n${url}\n`)}`

  return (
    <div className="space-y-2 pt-2">
      <Label htmlFor="custom-source">{ui("Add your own source", "Añade tu propia fuente")}</Label>
      <p id="custom-source-help" className="text-xs text-muted-foreground">
        {ui("Paste a newsroom, blog or public agency's site, or a Bluesky or Mastodon profile (its address or @handle). If it has a news feed, its stories and posts appear in your For You. Only you see them.",
            "Pega el sitio de un medio, blog o agencia pública, o un perfil de Bluesky o Mastodon (su dirección o @usuario). Si tiene un feed de noticias, sus historias y publicaciones aparecerán en tu Para ti. Solo tú las verás.")}
      </p>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void add() }}>
        <Input
          id="custom-source"
          type="text"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={ui("https:// or @handle", "https:// o @usuario")}
          value={address}
          onChange={(e) => { setAddress(e.target.value); if (status.kind !== "busy") setStatus({ kind: "idle" }) }}
          aria-describedby="custom-source-help custom-source-status"
          data-testid="input-custom-source"
        />
        <Button type="submit" variant="outline" disabled={status.kind === "busy" || address.trim().length < 3} data-testid="button-add-custom-source">
          {status.kind === "busy" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
          {ui("Add", "Añadir")}
        </Button>
      </form>
      <div id="custom-source-status" role="status" aria-live="polite" className="text-xs">
        {status.kind === "busy" && <span className="text-muted-foreground">{ui("Looking for a news feed…", "Buscando un feed de noticias…")}</span>}
        {status.kind === "added" && <span className="text-emerald-700 dark:text-emerald-400">{ui(`Added ${status.name}.`, `Se añadió ${status.name}.`)}</span>}
        {status.kind === "error" && <span className="text-destructive">{status.message}</span>}
        {status.kind === "no-feed" && (
          <span className="text-muted-foreground">
            {ui("That site doesn't have a news feed we can read. ", "Ese sitio no tiene un feed de noticias que podamos leer. ")}
            <a href={suggestHref(status.url)} className="font-medium text-[#0A3161] underline dark:text-[#8fb0e0]" data-testid="link-suggest-source">
              {ui("Suggest it to Pasquines", "Sugiérelo a Pasquines")}
            </a>
          </span>
        )}
      </div>
      {sources.length > 0 && (
        <ul className="space-y-1" aria-label={ui("Your sources", "Tus fuentes")}>
          {sources.map((source) => (
            <li key={source.url} className="flex items-center justify-between gap-2 rounded-md border px-3 py-1.5 text-sm">
              <a href={source.url} target="_blank" rel="noopener noreferrer" className="flex min-w-0 items-center gap-1.5 truncate hover:underline">
                <span className="truncate">{source.name}</span>
                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
              </a>
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={() => void remove(source.url)}
                aria-label={ui(`Remove ${source.name}`, `Quitar ${source.name}`)} data-testid={`button-remove-custom-source-${source.name}`}>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
