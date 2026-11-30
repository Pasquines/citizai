import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, GraduationCap, Sparkles, ExternalLink, Star } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface SchoolDistrict {
  districtName: string
  superintendent: string
  boardMeetingSchedule: string
  boardMeetingUrl?: string
  enrollmentUrl?: string
  numSchools: number
  gradeRange: string
  specialPrograms: string[]
  currentIssues: string[]
  budgetNote: string
  reportCardUrl?: string
}

interface CivicSchoolInfoProps {
  location: string
  language?: string
}

export default function CivicSchoolInfo({ location, language = "en" }: CivicSchoolInfoProps) {
  const [district, setDistrict] = useState<SchoolDistrict | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/schools", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setDistrict(data); setExpanded(true) },
    onError: () => toast({ title: "Could not load school district info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-foreground" />
            Public school district
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (district) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!district && !mutation.isPending ? "View district" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && district && (
        <CardContent className="space-y-3">
          <div>
            <p className="text-sm font-semibold">{district.districtName}</p>
            <p className="text-xs text-muted-foreground">{district.numSchools} schools · Grades {district.gradeRange}</p>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2 rounded-md bg-muted/40 border">
              <p className="text-muted-foreground">Superintendent</p>
              <p className="font-medium mt-0.5">{district.superintendent}</p>
            </div>
            <div className="p-2 rounded-md bg-muted/40 border">
              <p className="text-muted-foreground">School board meetings</p>
              <p className="font-medium mt-0.5">{district.boardMeetingSchedule}</p>
            </div>
          </div>

          {district.specialPrograms.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1.5">Special programs</p>
              <div className="flex flex-wrap gap-1">
                {district.specialPrograms.map((p, i) => (
                  <Badge key={i} variant="secondary" className="text-xs">{p}</Badge>
                ))}
              </div>
            </div>
          )}

          {district.currentIssues.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Current topics</p>
              <ul className="space-y-0.5">
                {district.currentIssues.map((issue, i) => (
                  <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                    <span className="text-[#B31942] shrink-0">·</span>{issue}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="text-xs"><span className="font-medium">Budget:</span> <span className="text-muted-foreground">{district.budgetNote}</span></p>

          <div className="flex flex-wrap gap-3 text-xs">
            {district.enrollmentUrl && (
              <a href={district.enrollmentUrl} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                <ExternalLink className="h-3 w-3" />Enrollment info
              </a>
            )}
            {district.boardMeetingUrl && (
              <a href={district.boardMeetingUrl} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                <ExternalLink className="h-3 w-3" />Board meetings
              </a>
            )}
            {district.reportCardUrl && (
              <a href={district.reportCardUrl} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                <Star className="h-3 w-3" />School report card
              </a>
            )}
          </div>
          <p className="text-xs text-muted-foreground">AI-generated. Visit your district's official website for current information.</p>
        </CardContent>
      )}
    </Card>
  )
}
