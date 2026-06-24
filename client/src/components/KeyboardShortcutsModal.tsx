import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Keyboard } from "lucide-react"

interface KeyboardShortcutsModalProps {
  isOpen: boolean
  onClose: () => void
}

const shortcuts = [
  { keys: ["?"], description: "Show keyboard shortcuts" },
  { keys: ["/"], description: "Focus article search" },
  { keys: ["Esc"], description: "Close any open modal" },
  { keys: ["T"], description: "Toggle dark / light mode" },
  { keys: ["F"], description: "Open 'For You' feed" },
  { keys: ["D"], description: "Open 'Discover' feed" },
  { keys: ["L"], description: "Open civic letter generator" },
  { keys: ["C"], description: "Open civic chat" },
  { keys: ["P"], description: "Take a position on an issue" },
  { keys: ["N"], description: "Start a civic petition" },
  { keys: ["R"], description: "Report a civic issue" },
  { keys: ["S"], description: "Open saved articles" },
]

function Kbd({ children }: { children: string }) {
  return (
    <kbd className="inline-flex items-center justify-center rounded border border-border bg-muted px-2 py-0.5 text-xs font-mono font-semibold text-foreground min-w-[1.75rem]">
      {children}
    </kbd>
  )
}

export default function KeyboardShortcutsModal({ isOpen, onClose }: KeyboardShortcutsModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="max-w-sm" data-testid="modal-keyboard-shortcuts">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Keyboard className="h-5 w-5" />
            Keyboard shortcuts
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-2">
          {shortcuts.map(({ keys, description }) => (
            <div key={keys.join("-")} className="flex items-center justify-between gap-4 py-1.5">
              <span className="text-sm text-muted-foreground">{description}</span>
              <div className="flex items-center gap-1 shrink-0">
                {keys.map((k) => <Kbd key={k}>{k}</Kbd>)}
              </div>
            </div>
          ))}
        </div>

        <p className="text-xs text-muted-foreground pt-1 border-t">
          Shortcuts are active when no text field is focused.
        </p>
      </DialogContent>
    </Dialog>
  )
}
