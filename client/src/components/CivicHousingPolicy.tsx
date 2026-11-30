import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Home, Sparkles, ExternalLink } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface HousingPolicyItem {
  program: string
  type: "rental-assistance" | "homeownership" | "zoning" | "affordable-housing" | "eviction-protection"
  eligibility: string
  status: "active" | "pending" | "expired"
  description: string
  applyUrl?: string
}

interface CivicHousingPolicyProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "rental-assistance": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "homeownership": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "zoning": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "affordable-housing": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "eviction-protection": "border-[#B31942] text-[#B31942]",
}

const STATUS_COLORS: Record<string, string> = {
  active: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  expired: "bg-muted text-muted-foreground",
}

export default function CivicHousingPolicy({ location, language = "en" }: CivicHousingPolicyProps) {
  const [items, setItems] = useState<HousingPolicyItem[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/housing-policy", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setItems(data.programs || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load housing policy", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Home className="h-5 w-5 text-green-600 dark:text-green-400" />
            Housing policy & programs
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (items) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!items && !mutation.isPending ? "Find programs" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && items && (
        <CardContent>
          {items.length === 0 ? (
            <p className="text-sm text-muted-foreground">No housing programs found.</p>
          ) : (
            <div className="space-y-3">
              {items.map((item, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{item.program}</p>
                    <div className="flex gap-1 shrink-0">
                      <Badge variant="outline" className={`text-xs ${TYPE_COLORS[item.type] ?? ""}`}>{item.type.replace(/-/g, " ")}</Badge>
                      <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${STATUS_COLORS[item.status]}`}>{item.status}</span>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">{item.description}</p>
                  <p className="text-xs"><span className="font-medium">Eligibility:</span> <span className="text-muted-foreground">{item.eligibility}</span></p>
                  {item.applyUrl && (
                    <a href={item.applyUrl} target="_blank" rel="noopener noreferrer"
                      className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                      <ExternalLink className="h-3 w-3" />Apply or learn more
                    </a>
                  )}
                  {i < items.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Verify eligibility with official program administrators.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
