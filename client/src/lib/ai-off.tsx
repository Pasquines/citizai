import { createContext, useContext } from "react"
import { useQuery } from "@tanstack/react-query"
import { useUser } from "@clerk/react"
import { apiRequest } from "@/lib/queryClient"
import { aiTurnedOff } from "@shared/ai-assistants"

// "No AI" (Settings → AI buttons): when the reader turns AI off, AI buttons are
// hidden or replaced with a note, and the server refuses AI requests for them.
const AiOffContext = createContext(false)

export const useAiOff = () => useContext(AiOffContext)

/** Reads the signed-in reader's choice (the same query the dashboard uses, so it's fetched once). */
export function AiOffProvider({ children }: { children: React.ReactNode }) {
  const { user } = useUser()
  const id = user ? user.externalId ?? user.id : undefined
  const { data } = useQuery({
    queryKey: ["/api/user/preferences", id],
    queryFn: async () => {
      if (!id) return null
      const res = await apiRequest("GET", `/api/user/preferences/${id}`)
      if (res.status === 404) return null
      if (!res.ok) throw new Error("Failed to fetch user profile")
      return res.json()
    },
    enabled: !!id,
  })
  return <AiOffContext.Provider value={aiTurnedOff((data as { aiAssistant?: unknown } | null | undefined)?.aiAssistant)}>{children}</AiOffContext.Provider>
}

/** In place of an AI action: says AI is off and where to turn it back on. */
export function AiOffNote({ spanish = false }: { spanish?: boolean }) {
  return (
    <p className="text-sm text-muted-foreground" data-testid="text-ai-off">
      {spanish
        ? "Desactivaste la IA en Configuración. Para usar esto, elige un asistente en Configuración → Botones de IA."
        : "You turned off AI in Settings. To use this, choose an assistant in Settings → AI buttons."}
    </p>
  )
}

/** For tests and previews. */
export function AiOffTestProvider({ off, children }: { off: boolean; children: React.ReactNode }) {
  return <AiOffContext.Provider value={off}>{children}</AiOffContext.Provider>
}
