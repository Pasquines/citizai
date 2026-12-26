import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Bell, Newspaper, Users, Scale, Calendar, MessageCircle, Sparkles, ArrowRight, BookOpen, Vote, Globe } from "lucide-react";
import citizaiIcon from "@assets/Citizai_icon_1773704198364.png";
import LocationMapBackground from "@/components/LocationMapBackground";
import { useAuthLanguage } from "@/components/auth/auth-language";
import { SiteSettingsMenu } from "@/components/SiteSettingsMenu";
import { SiteBrand } from "@/components/SiteBrand";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { SignUpConsent } from "@/components/auth/SignUpConsent";
import { introItem } from "@/lib/page-motion";
import { Link, useLocation } from "wouter";

const features = [
  { icon: MapPin, title: ["Location-aware", "Según tu ubicación"],
    description: ["News and updates specific to your neighborhood, city, and state. Your officials, your elections, your community.", "Noticias y novedades de tu vecindario, ciudad y estado. Tus funcionarios, tus elecciones, tu comunidad."] },
  { icon: Newspaper, title: ["Personalized feed", "Noticias personalizadas"],
    description: ["Articles matched to your interests — education, healthcare, environment, housing, and more. Two tabs: For You and Discover.", "Artículos según tus intereses: educación, salud, ambiente, vivienda y más. Dos pestañas: Para ti y Descubrir."] },
  { icon: Sparkles, title: ["AI summaries", "Resúmenes con IA"],
    description: ["AI summaries explain how civic stories may affect you, based on your location and interests.", "Resúmenes con IA que explican cómo las noticias cívicas pueden afectarte, según tu ubicación e intereses."] },
  { icon: Bell, title: ["Smart notifications", "Notificaciones útiles"],
    description: ["Stay updated on issues you follow with timely alerts and personalized weekly digests.", "Mantente al día con los temas que sigues mediante alertas oportunas y resúmenes semanales personalizados."] },
  { icon: Users, title: ["Find your officials", "Encuentra a tus funcionarios"],
    description: ["Live data on your elected representatives at every level — federal, state, and local. Message them directly.", "Datos al día sobre tus representantes electos en todos los niveles: federal, estatal y local. Escríbeles directamente."] },
  { icon: Vote, title: ["Voter tools", "Herramientas para votar"],
    description: ["Check your registration status, find polling locations, and get reminders before your registration expires.", "Verifica tu inscripción, encuentra dónde votar y recibe recordatorios antes de que venza tu inscripción."] },
  { icon: Scale, title: ["Track legislation", "Sigue la legislación"],
    description: ["Search bills in Congress, DC, the territories, Maryland and Virginia, with links to the official record.", "Busca proyectos de ley en el Congreso, DC, los territorios, Maryland y Virginia, con enlaces al registro oficial."] },
  { icon: Calendar, title: ["Civic calendar", "Calendario cívico"],
    description: ["National holidays, elections, filing deadlines, and your own community events — all in one place.", "Feriados nacionales, elecciones, fechas límite y los eventos de tu comunidad, todo en un solo lugar."] },
  { icon: MessageCircle, title: ["Ask your AI", "Pregunta a tu IA"],
    description: ["Write a civic question and open it in ChatGPT, Claude or Perplexity, with your place and a request for official sources.", "Escribe una pregunta cívica y ábrela en ChatGPT, Claude o Perplexity, con tu lugar y una petición de fuentes oficiales."] },
  { icon: BookOpen, title: ["My Actions", "Mis acciones"],
    description: ["Record your stances on issues, file community reports, and track your civic engagement over time.", "Registra tus posturas, reporta problemas en tu comunidad y sigue tu participación cívica con el tiempo."] },
  { icon: Globe, title: ["Multilingual", "Multilingüe"],
    description: ["English and Spanish throughout, plus machine-translated Samoan and Chamorro.", "Inglés y español en todo, además de samoano y chamorro con traducción automática."] },
  { icon: BookOpen, title: ["Civic resources", "Recursos cívicos"],
    description: ["Curated links to government portals, voter tools, legal aid, and civic education — all in one library.", "Enlaces seleccionados a portales de gobierno, herramientas para votar, ayuda legal y educación cívica, en una sola biblioteca."] },
];

export default function Landing() {
  const language = useAuthLanguage();
  const es = language === "es";
  const t = (en: string, spanish: string) => es ? spanish : en;
  const [, navigate] = useLocation();
  const handleLogin = () => {
    navigate("/sign-in");
  };
  const handleSignUp = () => {
    navigate("/sign-up");
  };

  return (
    <div className="location-map-home relative isolate min-h-screen bg-background">
      <LocationMapBackground />
      {/* Nav */}
      <SiteHeader transparent />

      <main>
        {/* Hero */}
        <section className="container mx-auto px-4 py-16 sm:py-24 text-center">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold mb-6 leading-tight" {...introItem(0)}>
            {t("Your guide to ", "Tu guía para la ")}
            <span className="text-primary">{t("civic life", "vida cívica")}</span>
          </h1>
          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10" {...introItem(1)}>
            {t("Citizai is a personalized civic platform that keeps you informed about local government, connects you to your representatives, and makes it easy to take action — all in one place.",
               "Citizai es una plataforma cívica personalizada que te mantiene al tanto del gobierno local, te conecta con tus representantes y facilita que actúes, todo en un solo lugar.")}
          </p>
          <Link {...introItem(2)} href="/about" className="mb-6 inline-flex min-h-11 items-center rounded-md px-2 text-sm font-medium text-foreground hover:text-primary">
            {language === "es" ? "Por qué estamos creando Citizai" : "Why we're building Citizai"}
          </Link>
          <div className="flex flex-col sm:flex-row gap-3 justify-center" {...introItem(3)}>
            <Button size="lg" onClick={handleLogin} data-testid="button-get-started" className="gap-2">
              {t("Get started", "Comenzar")}
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button size="lg" variant="outline" onClick={handleSignUp}>
              {t("Create your account", "Crea tu cuenta")}
            </Button>
          </div>
          <SignUpConsent language={language} className="mt-3 text-sm text-foreground/80" />
        </section>

        {/* Features grid */}
        <section className="container mx-auto px-4 py-16">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold mb-3">{t("Everything you need to be civically engaged", "Todo lo que necesitas para participar en la vida cívica")}</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              {t("Citizai brings together live government data, AI analysis, and civic tools into one focused experience.", "Citizai reúne datos de gobierno al día, análisis con IA y herramientas cívicas en una sola experiencia.")}
            </p>
          </div>
          <div className="citizai-feature-grid grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map(({ icon: Icon, title, description }) => (
              <Card key={title[0]} className="citizai-feature-card hover-elevate" data-testid="landing-feature">
                <CardHeader className="citizai-feature-head pb-2">
                  <div className="citizai-feature-title-row flex items-center gap-3">
                    <div className="citizai-feature-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10">
                      <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
                    </div>
                    <CardTitle className="citizai-feature-title text-base">{title[es ? 1 : 0]}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="citizai-feature-body">
                  <CardDescription className="text-sm leading-relaxed">{description[es ? 1 : 0]}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Territories callout */}
        <section className="bg-muted/30 border-y">
          <div className="container mx-auto px-4 py-12 text-center">
            <h3 className="text-xl font-bold mb-3">{t("Built for all 50 states and 5 US territories", "Hecho para los 50 estados y los 5 territorios de EE. UU.")}</h3>
            <p className="text-muted-foreground max-w-2xl mx-auto mb-4">
              {t("Puerto Rico, Guam, US Virgin Islands, American Samoa, and the Northern Mariana Islands are fully supported — with territory-specific officials, voter links, and local news.",
                 "Puerto Rico, Guam, las Islas Vírgenes de EE. UU., Samoa Americana y las Islas Marianas del Norte tienen apoyo completo, con funcionarios, enlaces electorales y noticias locales de cada territorio.")}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {(es ? ["Puerto Rico", "Guam", "Islas Vírgenes de EE. UU.", "Samoa Americana", "CNMI", "+ 50 estados"] : ["Puerto Rico", "Guam", "US Virgin Islands", "American Samoa", "CNMI", "+ 50 States"]).map((name) => (
                <Badge key={name} variant="outline">{name}</Badge>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="container mx-auto px-4 py-16 text-center">
          <div className="bg-card rounded-xl border p-10 max-w-2xl mx-auto">
            <img src={citizaiIcon} alt="Citizai" className="h-12 w-12 mx-auto mb-4 dark:invert" />
            <h3 className="text-2xl font-bold mb-3">{t("Ready to be a more informed citizen?", "¿Quieres estar mejor informado?")}</h3>
            <p className="text-muted-foreground mb-6">
              {t("Sign in with Google, GitHub, or Apple — it takes 30 seconds.", "Entra con Google, GitHub o Apple. Toma 30 segundos.")}
            </p>
            <Button size="lg" onClick={handleLogin} data-testid="button-cta-signin" className="gap-2">
              {t("Sign in now", "Entrar ahora")}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </section>
      </main>

      <SiteFooter mapCredit />
    </div>
  );
}
