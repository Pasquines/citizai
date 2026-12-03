import { useState } from "react"
import { useClerk } from "@clerk/react"
import { Download, Loader2, ShieldCheck, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { useInterfaceCopy } from "@/lib/interface-language"
import { browserData, clearBrowserData } from "@/lib/browser-data"

/** Settings → Your data: download everything, or delete the account. */
export default function AccountDataControls() {
  const ui = useInterfaceCopy()
  const { signOut } = useClerk()
  const word = ui("DELETE", "BORRAR")
  const [downloading, setDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState("")
  const [confirmText, setConfirmText] = useState("")
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState("")

  const download = async () => {
    setDownloading(true)
    setDownloadError("")
    try {
      const res = await fetch("/api/account/export", { credentials: "include" })
      if (!res.ok) throw new Error(String(res.status))
      const data = { ...(await res.json()), thisBrowser: browserData() }
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = `citizai-data-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch {
      setDownloadError(ui("Your data couldn't be downloaded. Try again, or email context@pasquines.us.", "No se pudieron descargar tus datos. Inténtalo de nuevo o escribe a context@pasquines.us."))
    } finally {
      setDownloading(false)
    }
  }

  const deleteAccount = async () => {
    setDeleting(true)
    setDeleteError("")
    try {
      const res = await fetch("/api/account", {
        method: "DELETE",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: confirmText }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok && !body.dataDeleted) throw new Error(body.error || String(res.status))
      clearBrowserData()
      if (body.dataDeleted) {
        setDeleteError(ui(
          "Your Citizai data was deleted, but your sign-in account wasn't. Email context@pasquines.us and we'll remove it.",
          "Tus datos de Citizai se borraron, pero tu cuenta de acceso no. Escribe a context@pasquines.us y la eliminaremos.",
        ))
        setDeleting(false)
        return
      }
      try { await signOut({ redirectUrl: "/" }) } catch { window.location.assign("/") }
    } catch {
      setDeleteError(ui("Nothing was deleted. Try again, or email context@pasquines.us.", "No se borró nada. Inténtalo de nuevo o escribe a context@pasquines.us."))
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-3" data-testid="account-data-controls">
      <div className="flex items-center gap-3">
        <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
        <h3 className="font-medium">{ui("Your data", "Tus datos")}</h3>
      </div>
      <p className="text-xs text-muted-foreground">
        {ui("Download a copy of everything Citizai stores for your account, plus what Citizai's tools keep in this browser, as a JSON file.",
            "Descarga una copia de todo lo que Citizai guarda de tu cuenta, y de lo que sus herramientas guardan en este navegador, en un archivo JSON.")}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={download} disabled={downloading} data-testid="button-download-data">
          {downloading ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Download aria-hidden="true" />}
          {ui("Download my data", "Descargar mis datos")}
        </Button>

        <AlertDialog onOpenChange={open => { if (!open) { setConfirmText(""); setDeleteError("") } }}>
          <AlertDialogTrigger asChild>
            <Button type="button" variant="outline" size="sm" className="text-red-700 hover:text-red-800 dark:text-red-400" data-testid="button-delete-account">
              <Trash2 aria-hidden="true" />
              {ui("Delete my account", "Borrar mi cuenta")}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent data-testid="dialog-delete-account">
            <AlertDialogHeader>
              <AlertDialogTitle>{ui("Delete your account?", "¿Borrar tu cuenta?")}</AlertDialogTitle>
              <AlertDialogDescription asChild>
                <div className="space-y-2 text-sm text-muted-foreground">
                  <p>{ui(
                    "This deletes your sign-in account and everything Citizai stores for you: your profile and settings, saved stories and tags, positions, issue reports, events you added (shared ones too), imported calendars and notifications. It also clears Citizai's tools in this browser.",
                    "Esto borra tu cuenta de acceso y todo lo que Citizai guarda de ti: tu perfil y configuración, historias guardadas y sus etiquetas, posturas, reportes, eventos que añadiste (también los compartidos), calendarios importados y notificaciones. También borra las herramientas de Citizai en este navegador.",
                  )}</p>
                  <p className="font-medium text-foreground">{ui("It can't be undone. Download your data first if you want a copy.", "No se puede deshacer. Descarga tus datos antes si quieres una copia.")}</p>
                </div>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="space-y-1.5">
              <Label htmlFor="delete-confirm">{ui(`Type ${word} to confirm`, `Escribe ${word} para confirmar`)}</Label>
              <Input id="delete-confirm" value={confirmText} onChange={e => setConfirmText(e.target.value)} autoComplete="off" data-testid="input-delete-confirm" />
            </div>
            {deleteError && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{deleteError}</p>}
            <AlertDialogFooter>
              <AlertDialogCancel>{ui("Cancel", "Cancelar")}</AlertDialogCancel>
              <Button type="button" variant="destructive" className="bg-red-700 text-white hover:bg-red-800" onClick={deleteAccount} disabled={deleting || confirmText.trim().toUpperCase() !== word} data-testid="button-confirm-delete-account">
                {deleting && <Loader2 className="animate-spin" aria-hidden="true" />}
                {ui("Delete my account", "Borrar mi cuenta")}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
      {downloadError && <p role="alert" className="text-xs text-red-700 dark:text-red-400">{downloadError}</p>}
    </div>
  )
}
