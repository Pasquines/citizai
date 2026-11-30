import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Bell, Newspaper, Users, Scale, Calendar, MessageCircle, Sparkles, ArrowRight, BookOpen, Vote, Globe } from "lucide-react";
import citizaiIcon from "@assets/Citizai_icon_1773704198364.png";
import LocationMapBackground from "@/components/LocationMapBackground";
import { useAuthLanguage } from "@/components/auth/auth-language";
import { SiteSettingsMenu } from "@/components/SiteSettingsMenu";
import { introItem } from "@/lib/page-motion";
import { Link, useLocation } from "wouter";

const features = [
  {
    icon: MapPin,
    title: "Location-aware",
    description: "News and updates specific to your neighborhood, city, and state. Your officials, your elections, your community.",
  },
  {
    icon: Newspaper,
    title: "Personalized feed",
    description: "Articles matched to your interests — education, healthcare, environment, housing, and more. Two tabs: For You and Discover.",
  },
  {
    icon: Sparkles,
    title: "AI summaries",
    description: "AI summaries explain how civic stories may affect you, based on your location and interests.",
  },
  {
    icon: Bell,
    title: "Smart notifications",
    description: "Stay updated on issues you follow with timely alerts and personalized weekly digests.",
  },
  {
    icon: Users,
    title: "Find your officials",
    description: "Live data on your elected representatives at every level — federal, state, and local. Message them directly.",
  },
  {
    icon: Vote,
    title: "Voter tools",
    description: "Check your registration status, find polling locations, and get reminders before your registration expires.",
  },
  {
    icon: Scale,
    title: "Track legislation",
    description: "Search US federal bills by topic. Get AI-powered summaries and direct links to Congress.gov.",
  },
  {
    icon: Calendar,
    title: "Civic calendar",
    description: "National holidays, elections, filing deadlines, and your own community events — all in one place.",
  },
  {
    icon: MessageCircle,
    title: "Civic AI chat",
    description: "Ask anything about government, voting, and civic life. Your AI assistant knows your location and keeps context.",
  },
  {
    icon: BookOpen,
    title: "My Actions",
    description: "Record your stances on issues, file community reports, and track your civic engagement over time.",
  },
  {
    icon: Globe,
    title: "Bilingual",
    description: "Full English and Spanish support — interface, AI responses, and article summaries all in your language.",
  },
  {
    icon: BookOpen,
    title: "Civic resources",
    description: "Curated links to government portals, voter tools, legal aid, and civic education — all in one library.",
  },
];

export default function Landing() {
  const language = useAuthLanguage();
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
      <header className="sticky top-0 z-50">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between" {...introItem(0, "fade")}>
          <div className="flex items-center gap-2">
            <img src={citizaiIcon} alt="Citizai" className="h-7 w-7 dark:invert" />
            <span className="text-xl font-bold text-black dark:text-white">Citizai</span>
          </div>
          <nav aria-label={language === "es" ? "Navegación pública" : "Public navigation"} className="citizai-public-nav flex items-center gap-2 sm:gap-4">
            <Link href="/partners" className="inline-flex min-h-11 items-center rounded-md px-2 text-sm font-medium text-foreground hover:text-primary">
              {language === "es" ? "Alianzas" : "Partners"}
            </Link>
            <SiteSettingsMenu />
            <Button onClick={handleLogin} data-testid="button-login">
              Sign in
            </Button>
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="container mx-auto px-4 py-16 sm:py-24 text-center">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold mb-6 leading-tight" {...introItem(0)}>
            Your guide to{" "}
            <span className="text-primary citizai-intro-mark">civic life</span>
          </h1>
          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10" {...introItem(1)}>
            Citizai is a personalized civic platform that keeps you informed about local government, 
            connects you to your representatives, and makes it easy to take action — all in one place.
          </p>
          <Link {...introItem(2)} href="/about" className="mb-6 inline-flex min-h-11 items-center rounded-md px-2 text-sm font-medium text-foreground hover:text-primary">
            {language === "es" ? "Por qué estamos creando Citizai" : "Why we're building Citizai"}
          </Link>
          <div className="flex flex-col sm:flex-row gap-3 justify-center" {...introItem(3)}>
            <Button size="lg" onClick={handleLogin} data-testid="button-get-started" className="gap-2">
              Get started
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button size="lg" variant="outline" onClick={handleSignUp}>
              Create your account
            </Button>
          </div>
        </section>

        {/* Features grid */}
        <section className="container mx-auto px-4 py-16">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold mb-3">Everything you need to be civically engaged</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Citizai brings together live government data, AI analysis, and civic tools into one focused experience.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map(({ icon: Icon, title, description }) => (
              <Card key={title} className="hover-elevate">
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <CardTitle className="text-base">{title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-sm leading-relaxed">{description}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Territories callout */}
        <section className="bg-muted/30 border-y">
          <div className="container mx-auto px-4 py-12 text-center">
            <h3 className="text-xl font-bold mb-3">Built for all 50 states and 5 US territories</h3>
            <p className="text-muted-foreground max-w-2xl mx-auto mb-4">
              Puerto Rico, Guam, US Virgin Islands, American Samoa, and the Northern Mariana Islands are fully supported —
              with territory-specific officials, voter links, and local news.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {["Puerto Rico", "Guam", "US Virgin Islands", "American Samoa", "CNMI", "+ 50 States"].map((t) => (
                <Badge key={t} variant="outline">{t}</Badge>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="container mx-auto px-4 py-16 text-center">
          <div className="bg-card rounded-xl border p-10 max-w-2xl mx-auto">
            <img src={citizaiIcon} alt="Citizai" className="h-12 w-12 mx-auto mb-4 dark:invert" />
            <h3 className="text-2xl font-bold mb-3">Ready to be a more informed citizen?</h3>
            <p className="text-muted-foreground mb-6">
              Sign in with Google, GitHub, or Apple — it takes 30 seconds.
            </p>
            <Button size="lg" onClick={handleLogin} data-testid="button-cta-signin" className="gap-2">
              Sign in now
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t bg-card">
        <div className="container mx-auto px-4 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} Citizai — Empowering civic engagement</p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link href="/about" className="inline-flex min-h-11 items-center hover:text-foreground">
              {language === "es" ? "Acerca de" : "About"}
            </Link>
            <Link href="/partners" className="inline-flex min-h-11 items-center hover:text-foreground">
              {language === "es" ? "Alianzas" : "Partners"}
            </Link>
            <span>MIT License</span>
            <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="hover:text-foreground">
              Open Source
            </a>
            <span>
              Street map: <a href="https://www.esri.com/" target="_blank" rel="noopener noreferrer" className="hover:text-foreground">© Esri</a>
              {" · HERE, Garmin, "}
              <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="hover:text-foreground">OpenStreetMap contributors</a>
              {" & the GIS user community"}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
