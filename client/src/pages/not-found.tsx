import { Link } from "wouter";
import { SiteFooter } from "@/components/SiteFooter";
import { useInterfaceCopy } from "@/lib/interface-language";

export default function NotFound() {
  const ui = useInterfaceCopy();
  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <div className="max-w-md text-center">
          <h1 className="text-2xl font-bold">{ui("Page not found", "Página no encontrada")}</h1>
          <p className="mt-3 text-sm text-muted-foreground">{ui("This page doesn't exist or has moved.", "Esta página no existe o se movió.")}</p>
          <Link href="/" className="mt-6 inline-flex min-h-11 items-center font-medium text-[#0A3161] underline underline-offset-4 dark:text-blue-300">
            {ui("Go to your home page", "Ir a tu inicio")}
          </Link>
        </div>
      </main>
      <SiteFooter signedIn />
    </div>
  );
}
