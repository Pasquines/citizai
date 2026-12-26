import { AppShell } from "@/components/AppHeader";
import { AiOffProvider } from "@/lib/ai-off";
import { lazy, Suspense, useEffect, useRef } from "react";
import { ClerkProvider, SignIn, SignUp, useClerk, useUser } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { Switch, Route, useLocation, Router as WouterRouter } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import Dashboard from "@/pages/Dashboard";
import Landing from "@/pages/Landing";
import { PageTranslator } from "@/lib/page-translator";
import { PageMeta } from "@/lib/page-meta";
import NotFound from "@/pages/not-found";
import { Skeleton } from "@/components/ui/skeleton";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { PageMotionController, useMotionLocation } from "@/lib/page-motion";
import { AuthBrandingShell } from "@/components/auth/AuthBrandingShell";
import { SignUpConsent } from "@/components/auth/SignUpConsent";
import {
  getClerkAppearance,
  getClerkLocalization,
} from "@/components/auth/auth-config";
import { useAuthLanguage } from "@/components/auth/auth-language";
import { useTheme } from "@/components/ThemeProvider";
import FeedbackLauncher from "@/components/FeedbackLauncher";

// Pages other than the home screen and landing page load when first visited, to keep the first download small.
const Partnerships = lazy(() => import("@/pages/Partnerships"));
const About = lazy(() => import("@/pages/About"));
const GetInvolved = lazy(() => import("@/pages/GetInvolved"));
const Legal = lazy(() => import("@/pages/Legal"));
const Onboarding = lazy(() => import("@/pages/Onboarding"));
const SavedArticles = lazy(() => import("@/pages/SavedArticles"));
const MyActions = lazy(() => import("@/pages/MyActions"));
const CivicCalendar = lazy(() => import("@/pages/CivicCalendar"));
const HelpCenter = lazy(() => import("@/pages/HelpCenter"));
const CivicResources = lazy(() => import("@/pages/CivicResources"));
const AdminUsage = lazy(() => import("@/pages/AdminUsage"));

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string) {
  return basePath && path.startsWith(basePath) ? path.slice(basePath.length) || "/" : path;
}

function WithAppHeader({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}

function AuthenticatedRoutes() {
  return (
    <>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/onboarding" component={Onboarding} />
        <Route path="/saved"><WithAppHeader><SavedArticles /></WithAppHeader></Route>
        <Route path="/actions"><WithAppHeader><MyActions /></WithAppHeader></Route>
        <Route path="/calendar"><WithAppHeader><CivicCalendar /></WithAppHeader></Route>
        <Route path="/help"><WithAppHeader><HelpCenter /></WithAppHeader></Route>
        <Route path="/resources"><WithAppHeader><CivicResources /></WithAppHeader></Route>
        <Route path="/admin"><WithAppHeader><AdminUsage /></WithAppHeader></Route>
        <Route component={NotFound} />
      </Switch>
    </>
  );
}

function UnauthenticatedRoutes() {
  return (
    <>
      <Switch>
        <Route path="/" component={Landing} />
        <Route component={Landing} />
      </Switch>
    </>
  );
}

function PageLoading() {
  const language = useAuthLanguage();
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-full max-w-2xl space-y-4 px-6" aria-busy="true" role="status"
        aria-label={language === "es" ? "Cargando Citizai" : "Loading Citizai"}>
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    </div>
  );
}

function AppRouter() {
  const { isLoaded, isSignedIn } = useUser();
  if (!isLoaded) return <PageLoading />;

  if (!isSignedIn) {
    return <UnauthenticatedRoutes />;
  }

  return <AuthenticatedRoutes />;
}

function App() {
  if (!clerkPubKey) throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY in .env file");
  return (
    <WouterRouter base={basePath} hook={useMotionLocation}>
      <ThemeProvider defaultTheme="light" storageKey="citizai-ui-theme">
        <ClerkProviderWithRoutes />
      </ThemeProvider>
    </WouterRouter>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const client = useQueryClient();
  const previous = useRef<string | null | undefined>(undefined);
  useEffect(() => addListener(({ user }) => {
    const id = user?.id ?? null;
    if (previous.current !== undefined && previous.current !== id) client.clear();
    previous.current = id;
  }), [addListener, client]);
  return null;
}

function SignInPage() {
  const language = useAuthLanguage();
  const { theme } = useTheme();
  const resolvedTheme = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches)
    ? "dark"
    : "light";
  return (
    <AuthBrandingShell language={language} basePath={basePath} theme={resolvedTheme}>
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
    </AuthBrandingShell>
  );
}

function SignUpPage() {
  const language = useAuthLanguage();
  const { theme } = useTheme();
  const resolvedTheme = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches)
    ? "dark"
    : "light";
  return (
    <AuthBrandingShell language={language} basePath={basePath} theme={resolvedTheme} note={<SignUpConsent language={language} absolute />}>
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
    </AuthBrandingShell>
  );
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();
  const { theme } = useTheme();
  const language = useAuthLanguage();
  const resolvedTheme = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches)
    ? "dark"
    : "light";
  return <ClerkProvider
    publishableKey={clerkPubKey}
    proxyUrl={clerkProxyUrl}
    appearance={getClerkAppearance(resolvedTheme)}
    signInUrl={`${basePath}/sign-in`}
    signUpUrl={`${basePath}/sign-up`}
    localization={getClerkLocalization(language)}
    routerPush={(to) => setLocation(stripBase(to))}
    routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
  >
    <QueryClientProvider client={queryClient}>
      <ClerkQueryClientCacheInvalidator />
      <AiOffProvider>
      <MotionProvider>
      <PageMotionController />
      <PageTranslator />
      <PageMeta />
      <ErrorBoundary>
        <TooltipProvider><Toaster /><Suspense fallback={<PageLoading />}><Switch>
            <Route path="/sign-in/*?" component={SignInPage} />
            <Route path="/sign-up/*?" component={SignUpPage} />
             <Route path="/about" component={About} />
             <Route path="/get-involved" component={GetInvolved} />
             <Route path="/privacy"><Legal kind="privacy" /></Route>
             <Route path="/terms"><Legal kind="terms" /></Route>
             <Route path="/welcome" component={Landing} />
             <Route path="/partners"><Partnerships type="overview" /></Route>
             <Route path="/partners/newsrooms"><Partnerships type="newsrooms" /></Route>
             <Route path="/partners/governments"><Partnerships type="governments" /></Route>
             <Route path="/partners/civic-organizations"><Partnerships type="civic-organizations" /></Route>
             <Route path="/partners/developers"><Partnerships type="developers" /></Route>
             <Route path="/partners/funders"><Partnerships type="funders" /></Route>
            <Route path="/" component={AppRouter} />
            <Route component={AppRouter} />
          </Switch></Suspense><FeedbackLauncher /></TooltipProvider>
      </ErrorBoundary>
      </MotionProvider>
      </AiOffProvider>
    </QueryClientProvider>
  </ClerkProvider>;
}

export default App;
