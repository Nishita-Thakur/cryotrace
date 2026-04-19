import { Link, Outlet, createFileRoute, useLocation } from "@tanstack/react-router";
import { Snowflake, Calculator, Map, LineChart, Info } from "lucide-react";

export const Route = createFileRoute("/_app")({
  component: AppLayout,
});

const tabs = [
  { to: "/", label: "Dashboard", icon: Snowflake },
  { to: "/integrity", label: "Integrity Score", icon: Calculator },
  { to: "/map", label: "Live Truck", icon: Map },
  { to: "/graph", label: "Temp Graph", icon: LineChart },
  { to: "/info", label: "Vaccine Info", icon: Info },
];

function AppLayout() {
  const loc = useLocation();
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-background/85 backdrop-blur-xl border-b border-border">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-lg bg-gradient-primary flex items-center justify-center shadow-soft group-hover:scale-105 transition-transform">
              <Snowflake className="w-5 h-5 text-primary-foreground" strokeWidth={2.5} />
            </div>
            <div className="leading-tight">
              <div className="font-bold text-foreground tracking-tight">ChainGuard</div>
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
                    active
                      ? "bg-background text-primary shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </Link>
              );
            })}
          </nav>
        </div>
        {/* Mobile tabs */}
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
        ChainGuard · Cold Chain Integrity Auditor for Pharmaceutical Distribution
      </footer>
    </div>
  );
}
