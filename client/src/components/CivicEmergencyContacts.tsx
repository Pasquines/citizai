import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Phone, AlertTriangle } from "lucide-react"

const CONTACTS = [
  { label: "Police non-emergency", number: "311", desc: "Report non-urgent local issues" },
  { label: "Report fraud / corruption", number: "1-800-424-5454", desc: "Federal Inspector General hotline" },
  { label: "FEMA disaster assistance", number: "1-800-621-3362", desc: "Federal disaster relief help" },
  { label: "Social Security Administration", number: "1-800-772-1213", desc: "Benefits and records questions" },
  { label: "Veterans Crisis Line", number: "1-800-273-8255", desc: "Press 1 for veteran support" },
  { label: "National domestic violence hotline", number: "1-800-799-7233", desc: "Confidential 24/7 help" },
]

export default function CivicEmergencyContacts() {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Phone className="h-5 w-5 text-foreground" />
          Government helplines
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-2 sm:grid-cols-2">
          {CONTACTS.map((c) => (
            <button
              key={c.number}
              onClick={() => window.open(`tel:${c.number}`, "_blank")}
              className="flex items-start gap-3 p-2.5 rounded-md border hover-elevate text-left"
            >
              <Phone className="h-4 w-4 text-foreground shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-sm font-medium leading-snug">{c.label}</p>
                <p className="text-xs text-muted-foreground">{c.number} — {c.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
