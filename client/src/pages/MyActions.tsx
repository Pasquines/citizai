import { useQuery, useMutation } from "@tanstack/react-query"
import { useAuth } from "@/hooks/use-auth"
import { useLocation } from "wouter"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { ArrowLeft, Users, MessageSquarePlus, Heart, Bell, Trash2, AlertTriangle, MapPin, Clock, ChevronRight, Pencil } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { queryClient, apiRequest } from "@/lib/queryClient"
import type { CivicPosition, IssueReport } from "@shared/schema"

const stanceConfig: Record<string, { label: string; className: string }> = {
  'strongly-support': { label: 'Strongly support', className: 'bg-green-700 text-white hover:bg-green-700' },
  'support':          { label: 'Support',          className: 'bg-green-500 text-white hover:bg-green-500' },
  'neutral':          { label: 'Neutral',           className: 'bg-gray-400 text-white hover:bg-gray-400' },
  'oppose':           { label: 'Oppose',            className: 'bg-red-400 text-white hover:bg-red-400' },
  'strongly-oppose':  { label: 'Strongly oppose',   className: 'bg-red-600 text-white hover:bg-red-600' },
}

const priorityConfig: Record<string, { label: string }> = {
  'high':   { label: 'High priority' },
  'medium': { label: 'Medium priority' },
  'low':    { label: 'Low priority' },
}

const STATUS_CYCLE: Record<string, string> = {
  'submitted':  'in-progress',
  'in-progress': 'resolved',
  'resolved':   'submitted',
}

const statusConfig: Record<string, { label: string; variant: 'secondary' | 'outline' | 'default' }> = {
  'submitted':   { label: 'Submitted',   variant: 'secondary' },
  'in-progress': { label: 'In progress', variant: 'default' },
  'resolved':    { label: 'Resolved',    variant: 'outline' },
}

const stanceOptions = [
  { value: 'strongly-support', label: 'Strongly support', color: 'bg-green-600' },
  { value: 'support',          label: 'Support',          color: 'bg-green-400' },
  { value: 'neutral',          label: 'Neutral',          color: 'bg-gray-400' },
  { value: 'oppose',           label: 'Oppose',           color: 'bg-red-400' },
  { value: 'strongly-oppose',  label: 'Strongly oppose',  color: 'bg-red-600' },
]

const priorityOptions = [
  { value: 'high',   label: 'High priority',   color: 'bg-red-500' },
  { value: 'medium', label: 'Medium priority',  color: 'bg-yellow-500' },
  { value: 'low',    label: 'Low priority',     color: 'bg-green-500' },
]

interface EditState {
  id: string
  issue: string
  stance: string
  priority: string
  reasoning: string
}

export default function MyActions() {
  const [, setLocation] = useLocation()
  const { user } = useAuth()
  const { toast } = useToast()
  const [editPosition, setEditPosition] = useState<EditState | null>(null)

  const { data: userProfile } = useQuery({
    queryKey: ['/api/user/preferences', user?.id],
    queryFn: async () => {
      if (!user?.id) return null
      const res = await fetch(`/api/user/preferences/${user.id}`)
      if (!res.ok) return null
      return res.json()
    },
    enabled: !!user?.id,
  })

  const { data: positions, isLoading: positionsLoading } = useQuery<CivicPosition[]>({
    queryKey: ['/api/user', user?.id, 'positions'],
    queryFn: async () => {
      if (!user?.id) return []
      const res = await fetch(`/api/user/${user.id}/positions`)
      if (!res.ok) return []
      return res.json()
    },
    enabled: !!user?.id,
  })

  const { data: issueReports, isLoading: reportsLoading } = useQuery<IssueReport[]>({
    queryKey: ['/api/user', user?.id, 'reports'],
    queryFn: async () => {
      if (!user?.id) return []
      const res = await fetch(`/api/user/${user.id}/reports`)
      if (!res.ok) return []
      return res.json()
    },
    enabled: !!user?.id,
  })

  const deletePosition = useMutation({
    mutationFn: async (positionId: string) => {
      await apiRequest('DELETE', `/api/user/${user?.id}/positions/${positionId}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user', user?.id, 'positions'] })
      toast({ title: "Position removed" })
    },
    onError: () => {
      toast({ title: "Could not remove position", variant: "destructive" })
    },
  })

  const updatePosition = useMutation({
    mutationFn: async (data: EditState) => {
      const res = await fetch(`/api/user/${user?.id}/positions/${data.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          issue: data.issue,
          stance: data.stance,
          priority: data.priority,
          reasoning: data.reasoning || undefined,
        }),
      })
      if (!res.ok) throw new Error('Failed to update')
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user', user?.id, 'positions'] })
      toast({ title: "Position updated" })
      setEditPosition(null)
    },
    onError: () => {
      toast({ title: "Could not update position", variant: "destructive" })
    },
  })

  const deleteReport = useMutation({
    mutationFn: async (reportId: string) => {
      await apiRequest('DELETE', `/api/user/${user?.id}/reports/${reportId}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user', user?.id, 'reports'] })
      toast({ title: "Report removed" })
    },
    onError: () => {
      toast({ title: "Could not remove report", variant: "destructive" })
    },
  })

  const updateReportStatus = useMutation({
    mutationFn: async ({ reportId, status }: { reportId: string; status: string }) => {
      const res = await fetch(`/api/user/${user?.id}/reports/${reportId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      if (!res.ok) throw new Error('Failed to update status')
      return res.json()
    },
    onSuccess: (_data, { status }) => {
      queryClient.invalidateQueries({ queryKey: ['/api/user', user?.id, 'reports'] })
      const cfg = statusConfig[status]
      toast({ title: `Status updated to "${cfg?.label ?? status}"` })
    },
    onError: () => {
      toast({ title: "Could not update status", variant: "destructive" })
    },
  })

  const followedIssues = userProfile?.followedIssues || []

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card px-3 sm:px-6 py-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => setLocation('/')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[#0A3161]" />
            <h1 className="text-xl font-semibold">My actions</h1>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-3 sm:px-6 py-4 sm:py-8 max-w-4xl">
        <div className="grid gap-6">
          {/* Followed Issues */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-[#B31942]" />
                Issues you follow
              </CardTitle>
            </CardHeader>
            <CardContent>
              {followedIssues.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">
                  You haven't followed any issues yet. Follow articles from your feed to track them here.
                </p>
              ) : (
                <div className="space-y-2">
                  {followedIssues.map((issue: string, index: number) => (
                    <div key={index} className="flex items-center gap-2 p-2 rounded-md bg-muted/50">
                      <Bell className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{issue}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Your Positions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquarePlus className="h-5 w-5 text-[#0A3161]" />
                Your positions
              </CardTitle>
            </CardHeader>
            <CardContent>
              {positionsLoading ? (
                <div className="space-y-3">
                  {[1, 2].map(i => <Skeleton key={i} className="h-16 w-full" />)}
                </div>
              ) : positions && positions.length > 0 ? (
                <div className="space-y-3">
                  {positions.map((position) => {
                    const stance = stanceConfig[position.stance] ?? { label: position.stance, className: 'bg-gray-400 text-white hover:bg-gray-400' }
                    const prio = priorityConfig[position.priority] ?? { label: position.priority }
                    return (
                      <div
                        key={position.id}
                        className="flex items-start justify-between gap-3 p-3 rounded-md bg-muted/50"
                        data-testid={`position-item-${position.id}`}
                      >
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <p className="font-medium text-sm leading-snug">{position.issue}</p>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge className={stance.className} data-testid={`position-stance-${position.id}`}>
                              {stance.label}
                            </Badge>
                            <Badge variant="outline" data-testid={`position-priority-${position.id}`}>
                              {prio.label}
                            </Badge>
                          </div>
                          {position.reasoning && (
                            <p className="text-xs text-muted-foreground line-clamp-2">{position.reasoning}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setEditPosition({
                              id: position.id,
                              issue: position.issue,
                              stance: position.stance,
                              priority: position.priority,
                              reasoning: position.reasoning || '',
                            })}
                            data-testid={`button-edit-position-${position.id}`}
                            className="text-muted-foreground"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                disabled={deletePosition.isPending}
                                data-testid={`button-delete-position-${position.id}`}
                                className="text-muted-foreground"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Remove this position?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Your stance on "<span className="font-medium text-foreground">{position.issue}</span>" will be permanently removed from your actions.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => deletePosition.mutate(position.id)}
                                  data-testid={`button-confirm-delete-position-${position.id}`}
                                >
                                  Remove
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="text-center py-4 space-y-3">
                  <p className="text-muted-foreground">
                    Positions you take on civic issues will appear here. Use the "Take position" action from your dashboard to record your stance.
                  </p>
                  <Button onClick={() => setLocation('/')}>Take a position</Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Reported Issues */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-[#B31942]" />
                Reported issues
              </CardTitle>
            </CardHeader>
            <CardContent>
              {reportsLoading ? (
                <div className="space-y-3">
                  {[1, 2].map(i => <Skeleton key={i} className="h-16 w-full" />)}
                </div>
              ) : issueReports && issueReports.length > 0 ? (
                <div className="space-y-3">
                  {issueReports.map((report) => {
                    const nextStatus = STATUS_CYCLE[report.status] ?? 'submitted'
                    const cfg = statusConfig[report.status] ?? statusConfig['submitted']
                    const nextCfg = statusConfig[nextStatus]
                    return (
                      <div
                        key={report.id}
                        className="flex items-start gap-3 p-3 rounded-md bg-muted/50"
                        data-testid={`report-item-${report.id}`}
                      >
                        <AlertTriangle className="h-4 w-4 text-muted-foreground flex-shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium text-sm">{report.issueType}</span>
                            <button
                              onClick={() => updateReportStatus.mutate({ reportId: report.id, status: nextStatus })}
                              disabled={updateReportStatus.isPending}
                              title={`Mark as ${nextCfg?.label}`}
                              data-testid={`button-cycle-status-${report.id}`}
                              className="flex items-center gap-1 group"
                            >
                              <Badge variant={cfg.variant} data-testid={`report-status-${report.id}`}>
                                {cfg.label}
                              </Badge>
                              <ChevronRight className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                            </button>
                          </div>
                          <p className="text-xs text-muted-foreground line-clamp-2">{report.description}</p>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                            {report.location && (
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {report.location}
                              </span>
                            )}
                            {report.createdAt && (
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {new Date(report.createdAt).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                        </div>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              disabled={deleteReport.isPending}
                              data-testid={`button-delete-report-${report.id}`}
                              className="flex-shrink-0 text-muted-foreground"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Remove this report?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Your report about "<span className="font-medium text-foreground">{report.issueType}</span>" will be permanently removed.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => deleteReport.mutate(report.id)}
                                data-testid={`button-confirm-delete-report-${report.id}`}
                              >
                                Remove
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="text-center py-4 space-y-3">
                  <p className="text-muted-foreground">
                    Issue reports you submit from the dashboard will appear here so you can track them.
                  </p>
                  <Button onClick={() => setLocation('/')}>Report an issue</Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Edit Position Dialog */}
      {editPosition && (
        <Dialog open={true} onOpenChange={(open) => { if (!open) setEditPosition(null) }}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto" data-testid="modal-edit-position">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Pencil className="h-5 w-5 text-primary" />
                Edit position
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="edit-issue">Issue</Label>
                <Input
                  id="edit-issue"
                  value={editPosition.issue}
                  onChange={(e) => setEditPosition(prev => prev ? { ...prev, issue: e.target.value } : null)}
                  data-testid="input-edit-issue"
                />
              </div>

              <div className="space-y-2">
                <Label>Stance</Label>
                <RadioGroup
                  value={editPosition.stance}
                  onValueChange={(v) => setEditPosition(prev => prev ? { ...prev, stance: v } : null)}
                  className="space-y-1.5"
                >
                  {stanceOptions.map((opt) => (
                    <div key={opt.value} className="flex items-center gap-2">
                      <RadioGroupItem value={opt.value} id={`edit-stance-${opt.value}`} data-testid={`radio-edit-stance-${opt.value}`} />
                      <Label htmlFor={`edit-stance-${opt.value}`} className="flex items-center gap-2 cursor-pointer">
                        <div className={`w-3 h-3 rounded-full ${opt.color}`} />
                        {opt.label}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <Label>Priority</Label>
                <RadioGroup
                  value={editPosition.priority}
                  onValueChange={(v) => setEditPosition(prev => prev ? { ...prev, priority: v } : null)}
                  className="flex gap-4"
                >
                  {priorityOptions.map((opt) => (
                    <div key={opt.value} className="flex items-center gap-2">
                      <RadioGroupItem value={opt.value} id={`edit-priority-${opt.value}`} data-testid={`radio-edit-priority-${opt.value}`} />
                      <Label htmlFor={`edit-priority-${opt.value}`} className="flex items-center gap-2 cursor-pointer">
                        <div className={`w-3 h-3 rounded-full ${opt.color}`} />
                        {opt.label}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-reasoning">Reasoning (optional)</Label>
                <Textarea
                  id="edit-reasoning"
                  value={editPosition.reasoning}
                  onChange={(e) => setEditPosition(prev => prev ? { ...prev, reasoning: e.target.value } : null)}
                  rows={3}
                  data-testid="textarea-edit-reasoning"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setEditPosition(null)} disabled={updatePosition.isPending}>
                Cancel
              </Button>
              <Button
                onClick={() => editPosition && updatePosition.mutate(editPosition)}
                disabled={!editPosition?.issue?.trim() || updatePosition.isPending}
                data-testid="button-save-edit-position"
              >
                {updatePosition.isPending ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
