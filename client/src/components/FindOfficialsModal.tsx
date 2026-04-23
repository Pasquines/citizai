import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { UserCheck, MapPin, ExternalLink, Search, Building, Globe, RefreshCw } from "lucide-react"
import { useQuery } from "@tanstack/react-query"

interface FindOfficialsModalProps {
  isOpen: boolean
  onClose: () => void
  userLocation?: {
    city: string
    state: string
  }
}

const lookupTools = [
  {
    name: "USA.gov representative lookup",
    description: "Find your federal, state, and local elected officials",
    url: "https://www.usa.gov/elected-officials",
    icon: Building,
  },
  {
    name: "Vote Smart",
    description: "Detailed information on candidates and elected officials",
    url: "https://justfacts.votesmart.org/officials",
    icon: Search,
  },
  {
    name: "Congress.gov",
    description: "Find your senators and representatives in Congress",
    url: "https://www.congress.gov/members/find-your-member",
    icon: Globe,
  },
]

const PR_LINKS = [
  { label: "PR Senate members", url: "https://senado.pr.gov/Pages/Senadores.aspx" },
  { label: "PR House members", url: "https://www.camara.pr.gov/representantes/" },
]

export default function FindOfficialsModal({ isOpen, onClose, userLocation }: FindOfficialsModalProps) {
  const state = userLocation?.state ?? ""

  const { data: officials = [], isLoading, isError } = useQuery<Array<{ name: string; title: string }>>({
    queryKey: ["/api/civic/officials", state],
    queryFn: async () => {
      if (!state) return []
      const res = await fetch(`/api/civic/officials?state=${encodeURIComponent(state)}`)
      if (!res.ok) throw new Error(`Failed to load officials: ${res.status}`)
      return res.json()
    },
    enabled: isOpen && !!state,
    staleTime: 24 * 60 * 60 * 1000,
    retry: 1,
  })

  const hasOfficials = !isLoading && !isError && officials.length > 0
  const isPuertoRico = state.toLowerCase().includes("puerto rico")

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto" data-testid="modal-find-officials">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-[#0A3161]" />
            Find your elected officials
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {userLocation && (
            <Card className="bg-muted/30">
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <span>Your location: {userLocation.city}, {userLocation.state}</span>
                </div>
              </CardContent>
            </Card>
          )}

          {state && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  Current officeholders
                  {isLoading && <RefreshCw className="h-4 w-4 animate-spin text-muted-foreground" />}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {isLoading && (
                  <>
                    <Skeleton className="h-16 w-full rounded-md" />
                    <Skeleton className="h-16 w-full rounded-md" />
                  </>
                )}

                {!isLoading && isError && (
                  <p className="text-sm text-muted-foreground">
                    Could not load live data. Use the lookup tools below to find your officials.
                  </p>
                )}

                {!isLoading && !isError && officials.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    No officeholder data found for {state}. Use the lookup tools below.
                  </p>
                )}

                {hasOfficials && officials.map((official, index) => (
                  <div key={index} className="p-3 bg-muted/30 rounded-md">
                    <h3 className="font-medium">{official.name}</h3>
                    <Badge variant="secondary" className="mt-1 text-xs">{official.title}</Badge>
                  </div>
                ))}

                {isPuertoRico && (
                  <div className="pt-2 flex flex-col gap-2">
                    {PR_LINKS.map((link) => (
                      <Button
                        key={link.url}
                        variant="outline"
                        className="w-full justify-start gap-2"
                        onClick={() => window.open(link.url, "_blank")}
                      >
                        <ExternalLink className="h-4 w-4" />
                        {link.label}
                      </Button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Official lookup tools</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground mb-4">
                Use these resources to find detailed information about your representatives:
              </p>
              {lookupTools.map((tool) => (
                <a
                  key={tool.url}
                  href={tool.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-4 rounded-md border hover-elevate"
                >
                  <div className="flex items-center gap-3">
                    <tool.icon className="h-5 w-5 text-[#0A3161]" />
                    <div>
                      <p className="font-medium">{tool.name}</p>
                      <p className="text-sm text-muted-foreground">{tool.description}</p>
                    </div>
                  </div>
                  <ExternalLink className="h-4 w-4 text-muted-foreground" />
                </a>
              ))}
            </CardContent>
          </Card>

          <Card className="border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-800">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 text-sm">
                <UserCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <span>Official data is sourced from Wikidata and refreshed every 24 hours.</span>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex justify-end pt-4">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
