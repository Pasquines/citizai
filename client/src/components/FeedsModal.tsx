import { useState, useEffect } from "react"
import { useInterfaceCopy } from "@/lib/interface-language"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { 
  Users, 
  Newspaper, 
  Building2, 
  Megaphone, 
  TreePine,
  Briefcase,
  Heart,
  Calendar,
  Rss
} from "lucide-react"

interface FeedsModalProps {
  isOpen: boolean
  onClose: () => void
  selectedFeedTypes: string[]
  onSave: (feedTypes: string[]) => Promise<void> | void
}

const spanishFeedCopy: Record<string, [string, string]> = {
  "my-representatives": ["Mis representantes", "Novedades de tus representantes locales y federales"],
  "civic-groups": ["Grupos cívicos", "Organizaciones comunitarias y grupos de defensa de tu zona"],
  news: ["Noticias locales", "Noticias de fuentes locales y regionales de confianza"],
  government: ["Novedades del gobierno", "Anuncios oficiales y novedades de organismos gubernamentales"],
  "public-meetings": ["Reuniones públicas", "Reuniones del concejo municipal, asambleas y otros actos públicos"],
  environmental: ["Medioambiente", "Políticas ambientales, iniciativas climáticas y sostenibilidad"],
  "business-development": ["Desarrollo económico", "Iniciativas empresariales, políticas económicas y proyectos de desarrollo"],
  advocacy: ["Defensa y campañas", "Campañas activas, iniciativas electorales y organizaciones de defensa"],
}

const FEED_TYPES = [
  {
    id: "my-representatives",
    name: "My Representatives",
    description: "Updates and news from your local and federal representatives",
    icon: Users,
  },
  {
    id: "civic-groups", 
    name: "Civic Groups",
    description: "Local community organizations and advocacy groups in your area",
    icon: Heart,
  },
  {
    id: "news",
    name: "Local News",
    description: "News from trusted local and regional news sources",
    icon: Newspaper,
  },
  {
    id: "government",
    name: "Government Updates",
    description: "Official announcements and policy updates from government agencies",
    icon: Building2,
  },
  {
    id: "public-meetings",
    name: "Public Meetings",
    description: "City council meetings, town halls, and other public proceedings",
    icon: Calendar,
  },
  {
    id: "environmental",
    name: "Environmental Issues",
    description: "Environmental policies, climate initiatives, and sustainability efforts",
    icon: TreePine,
  },
  {
    id: "business-development",
    name: "Economic Development",
    description: "Business initiatives, economic policies, and development projects",
    icon: Briefcase,
  },
  {
    id: "advocacy",
    name: "Advocacy & Campaigns",
    description: "Active campaigns, ballot initiatives, and advocacy organizations",
    icon: Megaphone,
  }
]

export default function FeedsModal({ isOpen, onClose, selectedFeedTypes, onSave }: FeedsModalProps) {
  const ui = useInterfaceCopy()
  const [localSelectedTypes, setLocalSelectedTypes] = useState<string[]>(selectedFeedTypes)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    setLocalSelectedTypes(selectedFeedTypes)
  }, [selectedFeedTypes, isOpen])

  const handleToggleFeed = (feedId: string) => {
    setLocalSelectedTypes(prev => 
      prev.includes(feedId) 
        ? prev.filter(id => id !== feedId)
        : [...prev, feedId]
    )
  }

  const handleSave = async () => {
    setIsSaving(true)
    await onSave(localSelectedTypes)
    setIsSaving(false)
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto" data-testid="modal-feeds">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Rss className="h-5 w-5" />
            {ui("Customize Your Feeds", "Personaliza tus fuentes")}
          </DialogTitle>
          <p className="text-sm text-muted-foreground">
            {ui("Select the types of civic content you'd like to see in your personalized feed", "Selecciona los tipos de contenido cívico que quieres ver en tu sección personalizada")}
          </p>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">
              {ui(`${localSelectedTypes.length} of ${FEED_TYPES.length} feed types selected`, `${localSelectedTypes.length} de ${FEED_TYPES.length} tipos de contenido seleccionados`)}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setLocalSelectedTypes([])}
                data-testid="button-deselect-all"
              >
                {ui("Deselect All", "Desmarcar todo")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setLocalSelectedTypes(FEED_TYPES.map(f => f.id))}
                data-testid="button-select-all"
              >
                {ui("Select All", "Seleccionar todo")}
              </Button>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {FEED_TYPES.map((feedType) => {
              const isSelected = localSelectedTypes.includes(feedType.id)
              const Icon = feedType.icon
              
              return (
                <Card 
                  key={feedType.id} 
                  className={`hover-elevate transition-colors ${
                    isSelected ? 'ring-2 ring-primary' : ''
                  }`}
                  data-testid={`feed-card-${feedType.id}`}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <Icon className="h-5 w-5 text-primary" />
                        <div>
                          <CardTitle className="text-base">{ui(feedType.name, spanishFeedCopy[feedType.id][0])}</CardTitle>
                        </div>
                      </div>
                      <Checkbox 
                        checked={isSelected}
                        onCheckedChange={() => handleToggleFeed(feedType.id)}
                        data-testid={`checkbox-${feedType.id}`}
                      />
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <p className="text-sm text-muted-foreground">
                      {ui(feedType.description, spanishFeedCopy[feedType.id][1])}
                    </p>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
        
        <div className="flex justify-end gap-3 pt-4">
          <Button
            variant="outline"
            onClick={onClose}
            data-testid="button-cancel-feeds"
          >
            {ui("Cancel", "Cancelar")}
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSaving}
            data-testid="button-save-feeds"
          >
            {isSaving ? ui("Saving...", "Guardando...") : ui("Save Feed Preferences", "Guardar preferencias")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}