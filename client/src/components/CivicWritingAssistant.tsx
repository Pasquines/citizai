import { useState } from "react"
import { useAiOff } from "@/lib/ai-off"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, PenLine, Copy, CheckCheck } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useInterfaceCopy } from "@/lib/interface-language"

const LETTER_TYPES = [
  { value: "official-letter", label: "Letter to elected official" },
  { value: "public-comment", label: "Public comment on proposed rule" },
  { value: "city-council", label: "City council public comment" },
  { value: "petition-support", label: "Petition statement of support" },
  { value: "foia-request", label: "FOIA records request" },
  { value: "complaint-letter", label: "Government complaint letter" },
]

function CivicWritingAssistantInner() {
  const ui = useInterfaceCopy()
  const letterLabels: Record<string, string> = {
    "official-letter": "Carta a un funcionario electo", "public-comment": "Comentario público sobre una norma propuesta",
    "city-council": "Comentario público ante el concejo municipal", "petition-support": "Declaración de apoyo a una petición",
    "foia-request": "Solicitud de documentos (FOIA)", "complaint-letter": "Carta de queja al gobierno",
  }
  const [topic, setTopic] = useState("")
  const [letterType, setLetterType] = useState("")
  const [result, setResult] = useState("")
  const [copied, setCopied] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/writing-help", { topic, letterType })
      return res.json()
    },
    onSuccess: (data) => {
      setResult(data.draft || "")
    },
    onError: () => toast({ title: ui("Could not generate draft", "No se pudo generar el borrador"), variant: "destructive" }),
  })

  const handleCopy = async () => {
    await navigator.clipboard.writeText(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <PenLine className="h-5 w-5 text-[#0A3161]" />
          {ui("Civic writing assistant", "Asistente de redacción cívica")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Select value={letterType} onValueChange={setLetterType}>
          <SelectTrigger>
            <SelectValue placeholder={ui("Select document type...", "Selecciona el tipo de documento...")} />
          </SelectTrigger>
          <SelectContent>
            {LETTER_TYPES.map(t => (
              <SelectItem key={t.value} value={t.value}>{ui(t.label, letterLabels[t.value])}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Textarea
          placeholder={ui("Describe your issue or topic (e.g. 'oppose the proposed rezoning of Oak Park from residential to commercial')", "Describe tu problema o tema (ej.: 'oposición al cambio de zonificación de Oak Park de residencial a comercial')")}
          value={topic}
          onChange={e => setTopic(e.target.value)}
          className="resize-none text-sm"
          rows={3}
        />

        <Button
          onClick={() => mutation.mutate()}
          disabled={!topic.trim() || !letterType || mutation.isPending}
          className="w-full"
        >
          {mutation.isPending ? (
            <><Loader2 className="h-4 w-4 animate-spin mr-2" />{ui("Generating draft...", "Generando borrador...")}</>
          ) : (
            ui("Generate draft", "Generar borrador")
          )}
        </Button>

        {result && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{ui("Draft", "Borrador")}</p>
              <Button variant="ghost" size="sm" onClick={handleCopy}>
                {copied ? <CheckCheck className="h-4 w-4 mr-1 text-green-600" /> : <Copy className="h-4 w-4 mr-1" />}
                {copied ? ui("Copied", "Copiado") : ui("Copy", "Copiar")}
              </Button>
            </div>
            <div className="p-3 rounded-md bg-muted/40 text-sm whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto">
              {result}
            </div>
            <p className="text-xs text-muted-foreground">{ui("Review and personalize before sending. Add your name, address, and date.", "Revisa y personaliza el texto antes de enviarlo. Añade tu nombre, dirección y la fecha.")}</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// Hidden when the reader chose No AI (Settings → AI buttons).
export default function CivicWritingAssistant() {
  return useAiOff() ? null : <CivicWritingAssistantInner  />
}
