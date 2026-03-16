import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MapPin, Bell, Newspaper, Users } from "lucide-react";
import citizaiIcon from "@assets/Citizai_icon_1773704198364.png";

export default function Landing() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted">
      <header className="container mx-auto px-4 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src={citizaiIcon} alt="Citizai" className="h-7 w-7 dark:invert" />
          <h1 className="text-2xl font-bold text-black dark:text-white">Citizai</h1>
        </div>
        <Button onClick={handleLogin} data-testid="button-login">
          Sign In
        </Button>
      </header>

      <main className="container mx-auto px-4 py-12">
        <section className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Your Guide to Civic Life
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
            Your personalized civic information platform. Stay informed about local government news, 
            policy updates, and community information tailored to your interests and location.
          </p>
          <Button size="lg" onClick={handleLogin} data-testid="button-get-started">
            Get Started
          </Button>
        </section>

        <section className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          <Card className="hover-elevate">
            <CardHeader>
              <MapPin className="h-10 w-10 text-primary mb-2" />
              <CardTitle>Location-based</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Get news and updates specific to your neighborhood, city, and state.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="hover-elevate">
            <CardHeader>
              <Newspaper className="h-10 w-10 text-primary mb-2" />
              <CardTitle>Personalized feed</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Articles matched to your interests - education, healthcare, environment, and more.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="hover-elevate">
            <CardHeader>
              <Bell className="h-10 w-10 text-primary mb-2" />
              <CardTitle>Smart notifications</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Stay updated on issues you follow with timely alerts and summaries.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="hover-elevate">
            <CardHeader>
              <Users className="h-10 w-10 text-primary mb-2" />
              <CardTitle>Civic engagement</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Tools to help you take action and engage with your representatives.
              </CardDescription>
            </CardContent>
          </Card>
        </section>

        <section className="text-center bg-card rounded-lg p-8">
          <h3 className="text-2xl font-bold mb-4">Ready to stay informed?</h3>
          <p className="text-muted-foreground mb-6">
            Sign in with Google, GitHub, Apple, or email to get started.
          </p>
          <Button size="lg" onClick={handleLogin} data-testid="button-cta-signin">
            Sign In Now
          </Button>
        </section>
      </main>

      <footer className="container mx-auto px-4 py-8 text-center text-muted-foreground">
        <p>&copy; {new Date().getFullYear()} Citizai. Empowering civic engagement.</p>
      </footer>
    </div>
  );
}
