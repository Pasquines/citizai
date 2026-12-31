import { useState } from "react"
import { useInterfaceLanguage } from "@/lib/interface-language"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  User,
  MapPin,
  Briefcase,
  Flag,
  CalendarCheck,
  IdCard,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  CheckCircle,
  Info,
  Lock,
} from "lucide-react"

interface ProfileEnrichmentData {
  streetAddress: string
  occupation: string
  partyAffiliation: string
  voterRegistrationStatus: string
  voterRegistrationExpiry: string
  driversLicenseExpiry: string
}

interface ProfileEnrichmentModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: Partial<ProfileEnrichmentData>) => Promise<void>
  onDismiss: () => void
  existing?: Partial<ProfileEnrichmentData>
}

const PARTY_OPTIONS = [
  { value: "democrat", label: "Democrat" },
  { value: "republican", label: "Republican" },
  { value: "independent", label: "Independent" },
  { value: "green", label: "Green" },
  { value: "libertarian", label: "Libertarian" },
  { value: "other", label: "Other" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
]

const VOTER_STATUS_OPTIONS = [
  { value: "registered", label: "Registered to vote" },
  { value: "not_registered", label: "Not registered" },
  { value: "pending", label: "Registration pending" },
  { value: "unsure", label: "Not sure" },
]

const STEPS = [
  { id: 0, label: "Personal", icon: User },
  { id: 1, label: "Civic identity", icon: Flag },
  { id: 2, label: "Reminders", icon: CalendarCheck },
  { id: 3, label: "Review", icon: CheckCircle },
]

function StepDot({ step, current }: { step: typeof STEPS[0]; current: number }) {
  const Icon = step.icon
  const done = current > step.id
  const active = current === step.id
  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition-colors ${
          done
            ? "border-primary bg-primary text-primary-foreground"
            : active
            ? "border-primary bg-background text-primary"
            : "border-muted bg-background text-muted-foreground"
        }`}
      >
        {done ? <CheckCircle className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
      </div>
      <span className={`text-xs ${active ? "text-primary font-medium" : "text-muted-foreground"}`}>
        {step.label}
      </span>
    </div>
  )
}

export default function ProfileEnrichmentModal({
  isOpen,
  onClose,
  onSave,
  onDismiss,
  existing = {},
}: ProfileEnrichmentModalProps) {
  const [step, setStep] = useState(0)
  const [isSaving, setIsSaving] = useState(false)
  const neverShared = useInterfaceLanguage() === "es" ? "Nunca se comparte a menos que tú lo decidas" : "Never shared unless you choose"
  const [data, setData] = useState<ProfileEnrichmentData>({
    streetAddress: existing.streetAddress || "",
    occupation: existing.occupation || "",
    partyAffiliation: existing.partyAffiliation || "",
    voterRegistrationStatus: existing.voterRegistrationStatus || "",
    voterRegistrationExpiry: existing.voterRegistrationExpiry || "",
    driversLicenseExpiry: existing.driversLicenseExpiry || "",
  })

  const set = (key: keyof ProfileEnrichmentData, value: string) =>
    setData((prev) => ({ ...prev, [key]: value }))

  const progress = ((step + 1) / STEPS.length) * 100

  const handleSave = async () => {
    setIsSaving(true)
    const payload: Partial<ProfileEnrichmentData> = {}
    if (data.streetAddress.trim()) payload.streetAddress = data.streetAddress.trim()
    if (data.occupation.trim()) payload.occupation = data.occupation.trim()
    if (data.partyAffiliation) payload.partyAffiliation = data.partyAffiliation
    if (data.voterRegistrationStatus) payload.voterRegistrationStatus = data.voterRegistrationStatus
    if (data.voterRegistrationExpiry) payload.voterRegistrationExpiry = data.voterRegistrationExpiry
    if (data.driversLicenseExpiry) payload.driversLicenseExpiry = data.driversLicenseExpiry
    await onSave(payload)
    setIsSaving(false)
    onClose()
  }

  const partyLabel = PARTY_OPTIONS.find((p) => p.value === data.partyAffiliation)?.label
  const voterLabel = VOTER_STATUS_OPTIONS.find((v) => v.value === data.voterRegistrationStatus)?.label

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg" data-testid="modal-profile-enrichment">
        <DialogHeader>
          <DialogTitle>Civic profile</DialogTitle>
          <DialogDescription>
            This information helps personalize your experience and set useful reminders. All fields are optional.
          </DialogDescription>
        </DialogHeader>

        {/* Step indicators */}
        <div className="flex items-start justify-between px-2">
          {STEPS.map((s, i) => (
            <div key={s.id} className="flex flex-1 items-start">
              <StepDot step={s} current={step} />
              {i < STEPS.length - 1 && (
                <div
                  className={`mt-4 flex-1 border-t-2 transition-colors ${
                    step > i ? "border-primary" : "border-muted"
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        <Progress value={progress} className="h-1" />

        {/* ── Step 0: Personal details ── */}
        {step === 0 && (
          <div className="space-y-5">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <MapPin className="h-4 w-4" />
              Personal details
            </div>

            <div className="space-y-2">
              <Label htmlFor="street-address">Street address</Label>
              <Input
                id="street-address"
                placeholder="123 Main St, Apt 4, San Juan, PR 00901"
                value={data.streetAddress}
                onChange={(e) => set("streetAddress", e.target.value)}
                data-testid="input-street-address"
              />
              <p className="text-xs text-muted-foreground">
                Used to identify your exact legislative districts and polling location.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="occupation">
                <Briefcase className="mr-1.5 inline h-3.5 w-3.5" />
                Occupation
              </Label>
              <Input
                id="occupation"
                placeholder="e.g., Teacher, Software engineer, Retired"
                value={data.occupation}
                onChange={(e) => set("occupation", e.target.value)}
                data-testid="input-occupation"
              />
            </div>
          </div>
        )}

        {/* ── Step 1: Civic identity ── */}
        {step === 1 && (
          <div className="space-y-5">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Flag className="h-4 w-4" />
              Civic identity
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <Label htmlFor="party">Party affiliation</Label>
                <span id="party-private" className="flex items-center gap-1 text-xs text-muted-foreground" data-testid="text-party-private">
                  <Lock className="h-3 w-3" aria-hidden="true" />{neverShared}
                </span>
              </div>
              <Select
                value={data.partyAffiliation}
                onValueChange={(v) => set("partyAffiliation", v)}
              >
                <SelectTrigger id="party" aria-describedby="party-private" data-testid="select-party">
                  <SelectValue placeholder="Select your affiliation..." />
                </SelectTrigger>
                <SelectContent>
                  {PARTY_OPTIONS.map((p) => (
                    <SelectItem key={p.value} value={p.value} data-testid={`option-party-${p.value}`}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Helps surface primary elections and party-specific civic events in your area.
              </p>
            </div>

            <div className="rounded-md border bg-muted/40 p-3">
              <div className="flex items-start gap-2">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">
                  Your party affiliation is stored privately and never shared or displayed publicly. It is only used to
                  tailor your feed and event recommendations.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ── Step 2: Reminders ── */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <CalendarCheck className="h-4 w-4" />
              Important reminders
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <Label htmlFor="voter-status">
                    <ShieldCheck className="mr-1.5 inline h-3.5 w-3.5" />
                    Voter registration status
                  </Label>
                  <span id="voter-private" className="flex items-center gap-1 text-xs text-muted-foreground" data-testid="text-voter-private">
                    <Lock className="h-3 w-3" aria-hidden="true" />{neverShared}
                  </span>
                </div>
                <Select
                  value={data.voterRegistrationStatus}
                  onValueChange={(v) => set("voterRegistrationStatus", v)}
                >
                  <SelectTrigger id="voter-status" aria-describedby="voter-private" data-testid="select-voter-status">
                    <SelectValue placeholder="Are you registered?" />
                  </SelectTrigger>
                  <SelectContent>
                    {VOTER_STATUS_OPTIONS.map((v) => (
                      <SelectItem key={v.value} value={v.value} data-testid={`option-voter-${v.value}`}>
                        {v.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="voter-expiry">Voter registration expires</Label>
                <Input
                  id="voter-expiry"
                  type="date"
                  value={data.voterRegistrationExpiry}
                  onChange={(e) => set("voterRegistrationExpiry", e.target.value)}
                  data-testid="input-voter-expiry"
                />
                <p className="text-xs text-muted-foreground">
                  Some states require periodic re-registration. We'll remind you before it lapses.
                </p>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label htmlFor="license-expiry">
                  <IdCard className="mr-1.5 inline h-3.5 w-3.5" />
                  Driver's license / state ID expires
                </Label>
                <Input
                  id="license-expiry"
                  type="date"
                  value={data.driversLicenseExpiry}
                  onChange={(e) => set("driversLicenseExpiry", e.target.value)}
                  data-testid="input-license-expiry"
                />
                <p className="text-xs text-muted-foreground">
                  An expired ID can prevent you from voting. We'll remind you 60 days before expiration.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ── Step 3: Review ── */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <CheckCircle className="h-4 w-4" />
              Review your information
            </div>

            <div className="space-y-3 rounded-md border p-4">
              <ReviewRow label="Street address" value={data.streetAddress || "—"} />
              <ReviewRow label="Occupation" value={data.occupation || "—"} />
              <Separator />
              <ReviewRow label="Party affiliation" value={partyLabel || "—"} />
              <Separator />
              <ReviewRow label="Voter registration" value={voterLabel || "—"} />
              <ReviewRow
                label="Voter reg. expires"
                value={data.voterRegistrationExpiry ? formatDate(data.voterRegistrationExpiry) : "—"}
              />
              <ReviewRow
                label="License / ID expires"
                value={data.driversLicenseExpiry ? formatDate(data.driversLicenseExpiry) : "—"}
              />
            </div>

            <div className="rounded-md border bg-muted/40 p-3">
              <div className="flex items-start gap-2">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">
                  You can update or delete any of this information at any time from your civic profile. Nothing here is
                  shared publicly.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex items-center justify-between pt-2">
          <div>
            {step === 0 ? (
              <Button variant="ghost" onClick={onDismiss} data-testid="button-profile-dismiss">
                Remind me later
              </Button>
            ) : (
              <Button variant="outline" onClick={() => setStep((s) => s - 1)} data-testid="button-profile-back">
                <ArrowLeft className="mr-1.5 h-4 w-4" />
                Back
              </Button>
            )}
          </div>

          <div>
            {step < STEPS.length - 1 ? (
              <Button onClick={() => setStep((s) => s + 1)} data-testid="button-profile-next">
                Next
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={handleSave} disabled={isSaving} data-testid="button-profile-save">
                {isSaving ? "Saving…" : "Save profile"}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium">{value}</span>
    </div>
  )
}

function formatDate(iso: string): string {
  try {
    return new Date(iso + "T00:00:00").toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  } catch {
    return iso
  }
}
