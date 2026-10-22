import { Children, isValidElement, useState, type ReactNode } from "react"
import { Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

// Match component references to their source filenames so tool names remain
// readable in production, where function names can be minified.
const modules = import.meta.glob(
  [
    "../components/{Civic*,*Widget,TrendingIssues,DigestCard,DailyCivicBriefing,PersonalizedIssuesWidget,LocalResourcesWidget}.tsx",
    "!../components/**/*.test.tsx",
  ],
  { eager: true, import: "default" },
) as Record<string, unknown>

const componentNames = new Map<unknown, string>(
  Object.entries(modules).map(([path, component]) => [
    component,
    path.split("/").pop()?.replace(/\.tsx$/, "") ?? "",
  ]),
)

const topics = [
  { id: "government", label: "Voting & government", pattern: /vot|election|ballot|candidate|legislat|bill|government|gov|council|district|policy|petition|campaign|amendment|public comment|public meeting|school board|lobby|term limits/i },
  { id: "rights", label: "Rights & legal", pattern: /rights|law|legal|justice|court|prison|bail|parole|record|defender|jury|arbitration|mediation|discrimination|privacy|consumer protection|whistleblower/i },
  { id: "housing", label: "Housing & local services", pattern: /housing|rent|mortgage|landlord|tenant|property|utility|water|permit|neighborhood|zoning|transit|transport|bicycl|bike|parking|park|library|road|infrastructure/i },
  { id: "health", label: "Health & family", pattern: /health|medic|disability|care|family|child|parent|senior|elder|food|benefit|veteran|crisis|vaccine|prescription/i },
  { id: "work", label: "Work & money", pattern: /job|work|labor|union|wage|business|tax|budget|debt|credit|bankrupt|finance|grant|employment|career/i },
  { id: "environment", label: "Environment & safety", pattern: /climate|environment|energy|pollution|air quality|recycl|disaster|flood|wildfire|hurricane|earthquake|safety|crime|fire/i },
  { id: "community", label: "Community & learning", pattern: /.*/ },
] as const

function titleFromName(name: string) {
  return name
    .replace(/^Civic/, "")
    .replace(/Widget$/, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim()
}

export default function DashboardResourceLibrary({ children }: { children: ReactNode }) {
  const [query, setQuery] = useState("")
  const [topic, setTopic] = useState("all")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const seenNames = new Map<string, number>()

  const items = Children.toArray(children).filter(isValidElement).map((element) => {
    const component = element.type
    const namedComponent = component as { displayName?: string; name?: string }
    const name = componentNames.get(component)
      ?? (typeof component === "function" ? namedComponent.displayName || namedComponent.name : "")
    const title = titleFromName(String(name || "Civic resource"))
    const occurrence = (seenNames.get(title) ?? 0) + 1
    seenNames.set(title, occurrence)
    const category = topics.find(({ pattern }) => pattern.test(title))!.id
    return {
      id: `${title}-${occurrence}`,
      title: occurrence > 1 ? `${title} (${occurrence})` : title,
      category,
      element,
    }
  })

  const filtered = items.filter(({ title, category }) =>
    (topic === "all" || category === topic) &&
    title.toLowerCase().includes(query.trim().toLowerCase()),
  )
  const selected = items.find(({ id }) => id === selectedId)

  return (
    <section aria-labelledby="resource-library-heading" className="space-y-4" data-testid="dashboard-resource-library">
      <div>
        <h3 id="resource-library-heading" className="text-lg font-semibold">Explore civic resources</h3>
        <p className="text-sm text-muted-foreground">
          Search by topic and open one resource at a time. {items.length} available for your profile.
        </p>
      </div>
      <div className="relative">
        <Search aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setSelectedId(null)
          }}
          placeholder="Search civic resources"
          aria-label="Search civic resources"
          className="pl-9"
        />
      </div>
      <div role="group" aria-label="Resource topics" className="flex gap-2 overflow-x-auto pb-1">
        {[{ id: "all", label: "All" }, ...topics].map(({ id, label }) => (
          <Button
            key={id}
            type="button"
            size="sm"
            variant={topic === id ? "default" : "outline"}
            aria-pressed={topic === id}
            className="shrink-0"
            onClick={() => {
              setTopic(id)
              setSelectedId(null)
            }}
          >
            {label}
          </Button>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <div aria-label="Available resources" className="max-h-72 overflow-y-auto rounded-lg border bg-card p-2 lg:max-h-[32rem]">
          {filtered.length ? filtered.map(({ id, title }) => (
            <button
              key={id}
              type="button"
              aria-pressed={selectedId === id}
              onClick={() => setSelectedId(id)}
              className={`block w-full rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${selectedId === id ? "bg-primary/10 font-medium text-primary" : ""}`}
            >
              {title}
            </button>
          )) : <p className="p-3 text-sm text-muted-foreground">No resources match your search.</p>}
        </div>
        <div className="min-w-0" aria-live="polite">
          {selected ? selected.element : (
            <div className="flex min-h-48 items-center justify-center rounded-lg border border-dashed bg-card p-6 text-center text-sm text-muted-foreground">
              Choose a resource to see its details.
            </div>
          )}
        </div>
      </div>
    </section>
  )
}