import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Mail, Phone, Globe, ChevronDown, ChevronUp, Loader2, Users } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface ContactInfo {
  name: string
  title: string
  email?: string
  phone?: string
  website?: string
  contactPage?: string
}

interface CivicContactWidgetProps {
  location: string
}

export default function CivicContactWidget({ location }: CivicContactWidgetProps) {
  const [expanded, setExpanded] = useState(false)
  const [contacts, setContacts] = useState<ContactInfo[] | null>(null)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/contact-info", { location })
      return res.json()
    },
    onSuccess: (data) => {
      setContacts(data.contacts || [])
      setExpanded(true)
    },
    onMutate: () => {
      setContacts(null)
      setExpanded(false)
    },
    onError: () => {
      toast({ title: "Could not load contact info", variant: "destructive" })
    },
  })

  const handleLoad = () => {
    if (contacts) {
      setExpanded(v => !v)
      return
    }
    mutation.mutate()
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-foreground" />
            Contact your officials
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLoad}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : expanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
            {!contacts && !mutation.isPending && "Load contacts"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && contacts && (
        <CardContent>
          {contacts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No contact info found for your location.</p>
          ) : (
            <div className="space-y-4">
              {contacts.map((c, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex items-start gap-2 flex-wrap">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{c.name}</p>
                      <Badge variant="secondary" className="text-xs mt-0.5">{c.title}</Badge>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {c.email && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => window.open(`mailto:${c.email}`, "_blank")}
                        className="text-xs h-7"
                      >
                        <Mail className="h-3 w-3 mr-1" />
                        Email
                      </Button>
                    )}
                    {c.phone && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => window.open(`tel:${c.phone}`, "_blank")}
                        className="text-xs h-7"
                      >
                        <Phone className="h-3 w-3 mr-1" />
                        {c.phone}
                      </Button>
                    )}
                    {(c.website || c.contactPage) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => window.open(c.contactPage || c.website, "_blank")}
                        className="text-xs h-7"
                      >
                        <Globe className="h-3 w-3 mr-1" />
                        Website
                      </Button>
                    )}
                  </div>
                  {i < contacts.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      )}
      {mutation.isError && (
        <CardContent className="space-y-2">
          <p className="text-sm text-destructive" role="alert">
            Couldn't generate a reliable answer. Please try again.
          </p>
          <Button size="sm" variant="outline" onClick={() => mutation.mutate()}>
            Try again
          </Button>
        </CardContent>
      )}
    </Card>
  )
}
