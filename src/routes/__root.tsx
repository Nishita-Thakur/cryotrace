import { Outlet, Link, createRootRoute, HeadContent, Scripts, useLocation } from "@tanstack/react-router";
import { Thermometer, Calculator, Map as MapIcon, LineChart, Info, LayoutDashboard } from "lucide-react";

import appCss from "../styles.css?url";

const tabs = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/integrity", label: "Integrity Score", icon: Calculator },
  { to: "/map", label: "Live", icon: MapIcon },
  { to: "/graph", label: "Temp Graph", icon: LineChart },
  { to: "/info", label: "Vaccine Info", icon: Info },
];

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <div className="mt-6">
          <Link to="/" className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "CryoTrace — Cold Chain Integrity Auditor" },
      { name: "description", content: "Reconstruct vaccine shipment temperature history and compute pharmaceutical product integrity scores." },
      { property: "og:title", content: "CryoTrace — Cold Chain Integrity Auditor" },
      { name: "twitter:title", content: "CryoTrace — Cold Chain Integrity Auditor" },
      { property: "og:description", content: "Reconstruct vaccine shipment temperature history and compute pharmaceutical product integrity scores." },
      { name: "twitter:description", content: "Reconstruct vaccine shipment temperature history and compute pharmaceutical product integrity scores." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/42694e2c-f33a-448c-bed4-686b6c66ef64/id-preview-e7e99f6d--577fbcb4-c8f7-40a5-a08d-75d399864895.lovable.app-1776567286625.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/42694e2c-f33a-448c-bed4-686b6c66ef64/id-preview-e7e99f6d--577fbcb4-c8f7-40a5-a08d-75d399864895.lovable.app-1776567286625.png" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:type", content: "website" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=VT323&family=JetBrains+Mono:wght@400;600&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const loc = useLocation();
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-background/85 backdrop-blur-xl border-b border-border">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-lg bg-gradient-vibrant flex items-center justify-center shadow-vibrant group-hover:scale-105 transition-transform">
              <Thermometer className="w-5 h-5 text-primary-foreground" strokeWidth={2.5} />
            </div>
            <div className="leading-tight">
              <div className="font-bold text-foreground tracking-tight">CryoTrace</div>
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Cold Chain Auditor</div>
            </div>
          </Link>
          <nav className="hidden md:flex items-center gap-1 bg-muted/40 rounded-full p-1 border border-border">
            {tabs.map((t) => {
              const active = loc.pathname === t.to;
              const Icon = t.icon;
              return (
                <Link
                  key={t.to}
                  to={t.to}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium transition-all ${
                    active ? "bg-background text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </Link>
              );
            })}
          </nav>
        </div>
        <nav className="md:hidden flex overflow-x-auto gap-1 px-4 pb-2">
          {tabs.map((t) => {
            const active = loc.pathname === t.to;
            const Icon = t.icon;
            return (
              <Link
                key={t.to}
                to={t.to}
                className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium ${
                  active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                }`}
              >
                <Icon className="w-3 h-3" />
                {t.label}
              </Link>
            );
          })}
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="border-t border-border mt-20 py-6 text-center text-xs text-muted-foreground">
        CryoTrace · Cold Chain Integrity Auditor for Pharmaceutical Distribution
      </footer>
    </div>
  );
}
