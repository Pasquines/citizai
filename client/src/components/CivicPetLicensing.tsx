import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Heart, Sparkles, ExternalLink, PhoneCall, DollarSign, CalendarDays, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface PetRule {
  species: string
  licenseRequired: boolean
  annualFee: string
  spayedNeuteredFee?: string
  renewalDate?: string
  requiredVaccinations: string[]
  onlineRenewalUrl?: string
  inPersonLocation?: string
  lateFeePenalty?: string
}

interface AnimalService {
  name: string
  type: "shelter" | "low-cost-vet" | "spay-neuter" | "lost-found" | "wildlife" | "dangerous-animal"
  description: string
  phone?: string
  url?: string
  address?: string
}

interface CivicPetLicensingProps {
  location: string
  language?: string
}

export default function CivicPetLicensing({ location, language = "en" }: CivicPetLicensingProps) {
  const [data, setData] = useState<{ rules: PetRule[], services: AnimalService[], licensePortalUrl?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/pet-licensing", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load pet licensing info", variant: "destructive" }),
  })

  const SERVICE_COLORS: Record<string, string> = {
    shelter: "border-[#B31942] text-[#B31942]",
    "low-cost-vet": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
    "spay-neuter": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
    "lost-found": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
    wildlife: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
    "dangerous-animal": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-[#B31942]" />
            Pet licensing &amp; animal services
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "View info" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.licensePortalUrl && (
            <a href={data.licensePortalUrl} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#B31942] hover:underline">
              <ExternalLink className="h-3.5 w-3.5" />License your pet online
            </a>
          )}

          {data.rules.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Pet license requirements</p>
              <div className="space-y-2">
                {data.rules.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <p className="text-xs font-medium capitalize">{r.species} {r.licenseRequired ? "" : <span className="text-muted-foreground font-normal">(no license required)</span>}</p>
                    {r.licenseRequired && (
                      <>
                        <div className="flex flex-wrap gap-3 text-xs">
                          <span className="flex items-center gap-0.5 font-medium text-foreground dark:text-blue-400"><DollarSign className="h-3 w-3" />Annual: {r.annualFee}</span>
                          {r.spayedNeuteredFee && <span className="text-muted-foreground">Spayed/neutered: {r.spayedNeuteredFee}</span>}
                        </div>
                        {r.renewalDate && <p className="text-xs text-muted-foreground flex items-center gap-1"><CalendarDays className="h-3 w-3" />Renew by: {r.renewalDate}</p>}
                        {r.lateFeePenalty && <p className="text-xs text-amber-600 dark:text-amber-400">Late fee: {r.lateFeePenalty}</p>}
                        {r.requiredVaccinations.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {r.requiredVaccinations.map((v, vi) => (
                              <span key={vi} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded flex items-center gap-0.5">
                                <CheckCircle2 className="h-2.5 w-2.5 text-green-500" />{v} required
                              </span>
                            ))}
                          </div>
                        )}
                        {r.onlineRenewalUrl && <a href={r.onlineRenewalUrl} target="_blank" rel="noopener noreferrer" className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Renew online</a>}
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.services.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Local animal services</p>
              <div className="space-y-1.5">
                {data.services.map((svc, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{svc.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${SERVICE_COLORS[svc.type]}`}>{svc.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{svc.description}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {svc.phone && <a href={`tel:${svc.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{svc.phone}</a>}
                      {svc.url && <a href={svc.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Website</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Verify fees and requirements with your local animal control or city clerk's office.</p>
        </CardContent>
      )}
    </Card>
  )
}
