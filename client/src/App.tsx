import { useEffect, useRef } from "react";
import { ClerkProvider, SignIn, SignUp, useClerk, useUser } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { shadcn } from "@clerk/themes";
import { Switch, Route, useLocation, Router as WouterRouter } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import Dashboard from "@/pages/Dashboard";
import Landing from "@/pages/Landing";
import Onboarding from "@/pages/Onboarding";
import SavedArticles from "@/pages/SavedArticles";
import MyActions from "@/pages/MyActions";
import CivicCalendar from "@/pages/CivicCalendar";
import HelpCenter from "@/pages/HelpCenter";
import CivicResources from "@/pages/CivicResources";
import NotFound from "@/pages/not-found";
import { Loader2 } from "lucide-react";

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string) {
  return basePath && path.startsWith(basePath) ? path.slice(basePath.length) || "/" : path;
}

const clerkAppearance = {
  theme: shadcn,
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "#0A3161",
    colorForeground: "#172033",
    colorMutedForeground: "#64748B",
    colorDanger: "#B42318",
    colorBackground: "#FFFFFF",
    colorInput: "#FFFFFF",
    colorInputForeground: "#172033",
    colorNeutral: "#CBD5E1",
    fontFamily: "Roboto, ui-sans-serif, system-ui, sans-serif",
    borderRadius: "0.75rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-white rounded-2xl w-[440px] max-w-full overflow-hidden",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: { color: "#172033" },
    headerSubtitle: { color: "#475569" },
    socialButtonsBlockButtonText: { color: "#172033" },
    formFieldLabel: { color: "#172033" },
    footerActionLink: { color: "#0A3161" },
    footerActionText: { color: "#475569" },
    dividerText: { color: "#475569" },
    identityPreviewEditButton: { color: "#0A3161" },
    formFieldSuccessText: { color: "#166534" },
    alertText: { color: "#9F1239" },
    logoBox: { marginBottom: "1rem" },
    logoImage: { height: "3rem" },
    socialButtonsBlockButton: { border: "1px solid #CBD5E1" },
    formButtonPrimary: { backgroundColor: "#0A3161", color: "#FFFFFF" },
    formFieldInput: { backgroundColor: "#FFFFFF", color: "#172033", border: "1px solid #CBD5E1" },
    footerAction: { backgroundColor: "#FFFFFF" },
    dividerLine: { backgroundColor: "#CBD5E1" },
    alert: { backgroundColor: "#FFF1F2" },
    otpCodeFieldInput: { color: "#172033", backgroundColor: "#FFFFFF" },
    formFieldRow: { color: "#172033" },
    main: { backgroundColor: "#FFFFFF" },
  },
};

function AuthenticatedRoutes() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/onboarding" component={Onboarding} />
      <Route path="/saved" component={SavedArticles} />
      <Route path="/actions" component={MyActions} />
      <Route path="/calendar" component={CivicCalendar} />
      <Route path="/help" component={HelpCenter} />
      <Route path="/resources" component={CivicResources} />
      <Route component={NotFound} />
    </Switch>
  );
}

function UnauthenticatedRoutes() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route component={Landing} />
    </Switch>
  );
}

function AppRouter() {
  const { isLoaded, isSignedIn } = useUser();
  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isSignedIn) {
    return <UnauthenticatedRoutes />;
  }

  return <AuthenticatedRoutes />;
}

function App() {
  if (!clerkPubKey) throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY in .env file");
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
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
  return <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
    <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
  </div>;
}

function SignUpPage() {
  return <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
    <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
  </div>;
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();
  return <ClerkProvider
    publishableKey={clerkPubKey}
    proxyUrl={clerkProxyUrl}
    appearance={clerkAppearance}
    signInUrl={`${basePath}/sign-in`}
    signUpUrl={`${basePath}/sign-up`}
    localization={{
      signIn: { start: { title: "Welcome back", subtitle: "Sign in to access your account" } },
      signUp: { start: { title: "Create your account", subtitle: "Get started today" } },
    }}
    routerPush={(to) => setLocation(stripBase(to))}
    routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
  >
    <QueryClientProvider client={queryClient}>
      <ClerkQueryClientCacheInvalidator />
      <ErrorBoundary>
        <ThemeProvider defaultTheme="light" storageKey="citizai-ui-theme">
          <TooltipProvider><Toaster /><Switch>
            <Route path="/sign-in/*?" component={SignInPage} />
            <Route path="/sign-up/*?" component={SignUpPage} />
            <Route path="/" component={AppRouter} />
            <Route component={AppRouter} />
          </Switch></TooltipProvider>
        </ThemeProvider>
      </ErrorBoundary>
    </QueryClientProvider>
  </ClerkProvider>;
}

export default App;
