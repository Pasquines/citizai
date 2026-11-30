import { useState, useRef, useEffect } from "react"
import { ChatMarkdown } from "@/components/ChatMarkdown"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { MessageCircle, Send, RotateCcw, Bot } from "lucide-react"
import { apiRequest } from "@/lib/queryClient"
import { civicChatResponseSchema } from "@/lib/aiResponse"
import { useInterfaceCopy } from "@/lib/interface-language"

interface Message {
  role: "user" | "assistant"
  content: string
}

interface CivicChatModalProps {
  isOpen: boolean
  onClose: () => void
  userLanguage?: string
  userLocation?: { city: string; state: string }
}

const STARTER_PROMPTS = [
  "How do I register to vote?",
  "What does my city council do?",
  "How can I report a pothole or public issue?",
  "What's the difference between a bill and a law?",
  "How do I contact my representative?",
  "What are my rights at a public meeting?",
]

const STARTER_PROMPTS_ES = [
  "¿Cómo me registro para votar?",
  "¿Qué hace mi concejo municipal?",
  "¿Cómo puedo reportar un bache u otro problema público?",
  "¿Cuál es la diferencia entre un proyecto de ley y una ley?",
  "¿Cómo contacto a mi representante?",
  "¿Cuáles son mis derechos en una reunión pública?",
]

export default function CivicChatModal({
  isOpen,
  onClose,
  userLanguage = "en",
  userLocation,
}: CivicChatModalProps) {
  const ui = useInterfaceCopy()
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(false)
  const [retryText, setRetryText] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, isLoading])

  const send = async (text: string, retry = false) => {
    if (!text.trim() || isLoading) return
    const userMessage: Message = { role: "user", content: text.trim() }
    const history = retry ? messages : [...messages, userMessage]
    setMessages(history)
    setInput("")
    setError(false)
    setRetryText(null)
    setIsLoading(true)

    try {
      const res = await apiRequest("POST", "/api/civic-chat", {
          message: text.trim(),
          history: retry ? messages.slice(0, -1) : messages,
          language: userLanguage,
          location: userLocation ? `${userLocation.city}, ${userLocation.state}` : undefined,
      })
      const parsed = civicChatResponseSchema.safeParse(await res.json())
      if (!parsed.success) throw new Error("Incomplete civic chat response")
      setMessages([...history, { role: "assistant", content: parsed.data.response }])
    } catch {
      setMessages(history)
      setError(true)
      setRetryText(text.trim())
    } finally {
      setIsLoading(false)
      setTimeout(() => textareaRef.current?.focus(), 50)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      send(input)
    }
  }

  const reset = () => {
    setMessages([])
    setInput("")
    setError(false)
    setRetryText(null)
    setTimeout(() => textareaRef.current?.focus(), 50)
  }

  const isEmpty = messages.length === 0

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent closeLabel={ui("Close", "Cerrar")} className="max-w-lg flex flex-col" style={{ height: "80vh", maxHeight: "600px" }} data-testid="modal-civic-chat">
        <DialogHeader className="shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-primary" />
            {ui("Civic assistant", "Asistente cívico")}
            {!isEmpty && (
              <Button variant="ghost" size="sm" onClick={reset} className="ml-auto gap-1.5 text-xs" data-testid="button-chat-reset">
                <RotateCcw className="h-3 w-3" />
                {ui("New chat", "Nueva conversación")}
              </Button>
            )}
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 min-h-0 pr-2">
          {isEmpty ? (
            <div className="space-y-4 py-2">
              <div className="flex gap-3">
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarFallback className="bg-primary/10 text-primary text-xs">
                    <Bot className="h-4 w-4" />
                  </AvatarFallback>
                </Avatar>
                <div className="rounded-md bg-muted/60 px-3 py-2.5 text-sm leading-relaxed max-w-[85%]">
                  {ui("Hi! I'm your civic assistant. Ask me anything about government, voting, public services, or how to get involved in your community.", "¡Hola! Soy tu asistente cívico. Pregúntame sobre el gobierno, las votaciones, los servicios públicos o cómo participar en tu comunidad.")}
                  {userLocation && (
                    <span className="block mt-1 text-xs text-muted-foreground">
                      {ui("I'll tailor answers for", "Adaptaré mis respuestas a")} {userLocation.city}, {userLocation.state}.
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-2 pl-11">
                <p className="text-xs text-muted-foreground">{ui("Try asking:", "Prueba a preguntar:")}</p>
                <div className="flex flex-col gap-1.5">
                  {STARTER_PROMPTS.map((prompt, index) => (
                    <button
                      key={prompt}
                      onClick={() => send(prompt)}
                      className="text-left text-sm px-3 py-2 rounded-md border bg-background hover-elevate"
                      data-testid={`starter-prompt-${prompt.slice(0, 20).replace(/\s/g, "-").toLowerCase()}`}
                    >
                      {ui(prompt, STARTER_PROMPTS_ES[index])}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4 py-2">
              {messages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
                  data-testid={`chat-message-${i}`}
                >
                  <Avatar className="h-8 w-8 shrink-0">
                    <AvatarFallback className={`text-xs ${msg.role === "assistant" ? "bg-primary/10 text-primary" : "bg-muted"}`}>
                      {msg.role === "assistant" ? <Bot className="h-4 w-4" /> : ui("Me", "Yo")}
                    </AvatarFallback>
                  </Avatar>
                  <div
                    className={`rounded-md px-3 py-2.5 text-sm leading-relaxed max-w-[80%] ${
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground whitespace-pre-wrap"
                        : "bg-muted/60"
                    }`}
                  >
                    {msg.role === "assistant" ? <ChatMarkdown text={msg.content} /> : msg.content}
                  </div>
                </div>
              ))}

              {isLoading && (
                <div className="flex gap-3" data-testid="chat-loading">
                  <Avatar className="h-8 w-8 shrink-0">
                    <AvatarFallback className="bg-primary/10 text-primary text-xs">
                      <Bot className="h-4 w-4" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="rounded-md bg-muted/60 px-3 py-2.5 flex items-center gap-1.5">
                    <Skeleton className="h-2 w-2 rounded-full animate-pulse" />
                    <Skeleton className="h-2 w-2 rounded-full animate-pulse [animation-delay:150ms]" />
                    <Skeleton className="h-2 w-2 rounded-full animate-pulse [animation-delay:300ms]" />
                  </div>
                </div>
              )}
              {error && (
                <div className="flex items-center gap-2 text-sm text-destructive" role="alert">
                  <span>{ui("Couldn't generate a reliable answer. Please try again.", "No se pudo generar una respuesta fiable. Inténtalo de nuevo.")}</span>
                  {retryText && (
                    <Button variant="outline" size="sm" onClick={() => send(retryText, true)} data-testid="button-chat-retry">
                      {ui("Try again", "Intentar de nuevo")}
                    </Button>
                  )}
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </ScrollArea>

        <div className="shrink-0 flex gap-2 pt-2 border-t">
          <Textarea
            ref={textareaRef}
            placeholder={ui("Ask a civic question…", "Haz una pregunta cívica…")}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={2}
            className="resize-none text-sm"
            data-testid="input-civic-chat"
          />
          <Button
            size="icon"
            onClick={() => send(input)}
            disabled={isLoading || !input.trim()}
            className="self-end shrink-0"
            data-testid="button-chat-send"
            aria-label={ui("Send message", "Enviar mensaje")}
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
