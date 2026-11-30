import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Home, Sparkles, ExternalLink, TrendingUp, TrendingDown, Minus } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface HousingMarketData {
  medianHomePrice: string
  medianRent: string
  priceChange12m: string
  priceChangeTrend: "up" | "down" | "stable"
  rentChange12m: string
  rentChangeTrend: "up" | "down" | "stable"
  daysOnMarket: string
  inventoryLevel: "low" | "moderate" | "high"
  affordabilityIndex: string
  firstTimeBuyerPrograms: Array<{ name: string; url?: string; benefit: string }>
  rentalVacancyRate: string
  housingOutlook: string
  keyStats: Array<{ label: string; value: string }>
}

interface CivicHousingMarketProps {
  location: string
  language?: string
}

const TrendIcon = ({ trend }: { trend: "up" | "down" | "stable" }) => {
  if (trend === "up") return <TrendingUp className="h-3 w-3 text-[#B31942]" />
  if (trend === "down") return <TrendingDown className="h-3 w-3 text-green-500" />
  return <Minus className="h-3 w-3 text-muted-foreground" />
}

export default function CivicHousingMarket({ location, language = "en" }: CivicHousingMarketProps) {
  const [data, setData] = useState<HousingMarketData | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/housing-market", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load housing market data", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Home className="h-5 w-5 text-foreground" />
            Local housing market
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "View market" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-muted rounded-md p-2">
              <p className="text-muted-foreground">Median home price</p>
              <div className="flex items-center gap-1">
                <p className="font-semibold">{data.medianHomePrice}</p>
                <TrendIcon trend={data.priceChangeTrend} />
                <span className={data.priceChangeTrend === "up" ? "text-[#B31942]" : "text-green-500"}>{data.priceChange12m}</span>
              </div>
            </div>
            <div className="bg-muted rounded-md p-2">
              <p className="text-muted-foreground">Median rent/mo</p>
              <div className="flex items-center gap-1">
                <p className="font-semibold">{data.medianRent}</p>
                <TrendIcon trend={data.rentChangeTrend} />
                <span className={data.rentChangeTrend === "up" ? "text-[#B31942]" : "text-green-500"}>{data.rentChange12m}</span>
              </div>
            </div>
            <div className="bg-muted rounded-md p-2">
              <p className="text-muted-foreground">Days on market</p>
              <p className="font-semibold">{data.daysOnMarket}</p>
            </div>
            <div className="bg-muted rounded-md p-2">
              <p className="text-muted-foreground">Inventory</p>
              <p className={`font-semibold ${data.inventoryLevel === "low" ? "text-[#B31942]" : data.inventoryLevel === "high" ? "text-green-600 dark:text-green-400" : "text-amber-500"}`}>{data.inventoryLevel}</p>
            </div>
            <div className="bg-muted rounded-md p-2 col-span-2">
              <p className="text-muted-foreground">Rental vacancy rate</p>
              <p className="font-semibold">{data.rentalVacancyRate}</p>
            </div>
          </div>

          {data.keyStats.length > 0 && (
            <div className="grid grid-cols-2 gap-1 text-xs">
              {data.keyStats.map((stat, i) => (
                <div key={i} className="flex justify-between">
                  <span className="text-muted-foreground">{stat.label}</span>
                  <span className="font-medium">{stat.value}</span>
                </div>
              ))}
            </div>
          )}

          <div>
            <p className="text-xs font-semibold mb-0.5">Market outlook</p>
            <p className="text-xs text-muted-foreground">{data.housingOutlook}</p>
          </div>

          {data.firstTimeBuyerPrograms.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">First-time buyer programs</p>
              <div className="space-y-1">
                {data.firstTimeBuyerPrograms.map((prog, i) => (
                  <div key={i} className="flex items-start gap-1.5 flex-wrap">
                    <span className="text-foreground shrink-0 mt-0.5">•</span>
                    <div className="flex-1">
                      {prog.url
                        ? <a href={prog.url} target="_blank" rel="noopener noreferrer" className="text-xs text-foreground dark:text-blue-400 hover:underline flex items-center gap-1">{prog.name} <ExternalLink className="h-2.5 w-2.5" /></a>
                        : <p className="text-xs font-medium">{prog.name}</p>}
                      <p className="text-xs text-muted-foreground">{prog.benefit}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated estimates. Check Zillow, Realtor.com, and HUD.gov for current market data.</p>
        </CardContent>
      )}
    </Card>
  )
}
