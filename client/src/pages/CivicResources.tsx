import { useLocation } from "wouter"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Library, ExternalLink, Globe, Building, Vote, Scale, Users } from "lucide-react"

const resourceCategories = [
  {
    title: "Government services",
    icon: Building,
    resources: [
      { name: "USA.gov", description: "Official US government services and information", url: "https://www.usa.gov" },
      { name: "Puerto Rico Government", description: "Official PR government portal", url: "https://www.pr.gov" },
      { name: "Benefits.gov", description: "Find government benefits you may be eligible for", url: "https://www.benefits.gov" }
    ]
  },
  {
    title: "Voting & elections",
    icon: Vote,
    resources: [
      { name: "Vote.gov", description: "Register to vote and find election info", url: "https://vote.gov" },
      { name: "Ballotpedia", description: "Encyclopedia of American politics", url: "https://ballotpedia.org" },
      { name: "Vote Smart", description: "Research candidates and elected officials", url: "https://justfacts.votesmart.org" }
    ]
  },
  {
    title: "Legislation & policy",
    icon: Scale,
    resources: [
      { name: "Congress.gov", description: "Track federal bills and laws", url: "https://www.congress.gov" },
      { name: "GovTrack", description: "Track Congress and legislation", url: "https://www.govtrack.us" },
      { name: "OpenSecrets", description: "Money in politics data", url: "https://www.opensecrets.org" }
    ]
  },
  {
    title: "Civic engagement",
    icon: Users,
    resources: [
      { name: "Rock the Vote", description: "Youth voter engagement", url: "https://www.rockthevote.org" },
      { name: "League of Women Voters", description: "Nonpartisan voter education", url: "https://www.lwv.org" },
      { name: "Common Cause", description: "Democracy reform advocacy", url: "https://www.commoncause.org" }
    ]
  }
]

export default function CivicResources() {
  const [, setLocation] = useLocation()

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card px-3 sm:px-6 py-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => setLocation('/')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <Library className="h-5 w-5 text-[#0A3161]" />
            <h1 className="text-xl font-semibold">Civic resources</h1>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-3 sm:px-6 py-4 sm:py-8 max-w-4xl">
        <div className="grid gap-6">
          <Card className="border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-800">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <span className="text-sm">
                  Curated links to trusted government and civic resources to help you stay informed and engaged.
                </span>
              </div>
            </CardContent>
          </Card>

          {resourceCategories.map((category, index) => (
            <Card key={index}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <category.icon className="h-5 w-5 text-[#0A3161]" />
                  {category.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {category.resources.map((resource, rIndex) => (
                  <a
                    key={rIndex}
                    href={resource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-3 rounded-md bg-muted/50 hover-elevate"
                  >
                    <div>
                      <p className="font-medium">{resource.name}</p>
                      <p className="text-sm text-muted-foreground">{resource.description}</p>
                    </div>
                    <ExternalLink className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  </a>
                ))}
              </CardContent>
            </Card>
          ))}

          <Card>
            <CardContent className="pt-4">
              <div className="text-center">
                <Badge variant="secondary" className="mb-2">Tip</Badge>
                <p className="text-sm text-muted-foreground">
                  Bookmark this page for quick access to essential civic resources.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
