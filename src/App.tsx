import {
  FileCheck2,
  FileSearch,
  Headset,
  LayoutDashboard,
  LayoutGrid,
  ListChecks,
  ListTree,
  MessagesSquare,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import { isAttention, useApp } from "./store";
import type { ScreenId } from "./types";
import Overview from "./screens/Overview";
import PatientSession from "./screens/PatientSession";
import ConsentCenter from "./screens/ConsentCenter";
import AgentWorkspace from "./screens/AgentWorkspace";
import ExceptionQueue from "./screens/ExceptionQueue";
import DownstreamBoard from "./screens/DownstreamBoard";
import IntakeBuilder from "./screens/IntakeBuilder";
import RulesConsole from "./screens/RulesConsole";
import AuditQuality from "./screens/AuditQuality";
import { cx } from "./components/ui";
import { AgendaCard } from "./components/demo/AgendaCard";
import { FakeCursor } from "./components/demo/FakeCursor";
import { DemoControlBar } from "./components/demo/DemoControlBar";

interface NavItem {
  id: ScreenId;
  label: string;
  icon: typeof LayoutDashboard;
}

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Demo",
    items: [{ id: "overview", label: "Overview", icon: LayoutDashboard }],
  },
  {
    label: "Patient",
    items: [
      { id: "patient", label: "Intake session", icon: MessagesSquare },
      { id: "consent", label: "Consent center", icon: FileCheck2 },
    ],
  },
  {
    label: "Operations",
    items: [
      { id: "agent", label: "Agent workspace", icon: Headset },
      { id: "exceptions", label: "Exception queue", icon: ListChecks },
      { id: "board", label: "Downstream status", icon: LayoutGrid },
    ],
  },
  {
    label: "Admin & compliance",
    items: [
      { id: "builder", label: "Intake builder", icon: ListTree },
      { id: "rules", label: "Rules & mappings", icon: SlidersHorizontal },
      { id: "audit", label: "Audit & quality", icon: FileSearch },
    ],
  },
];

function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-brand-500 shadow-sm">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 12.5l3.6 3.6L18 7.5" />
        </svg>
      </span>
      <div className={compact ? "" : "leading-tight"}>
        <div className="text-[16px] font-semibold tracking-[-0.01em] text-white">IntakeMe</div>
        {!compact && (
          <div className="text-[10.5px] font-medium tracking-wide text-brand-200/70">
            Unified verified intake · v0.4
          </div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const screen = useApp((s) => s.screen);
  const setScreen = useApp((s) => s.setScreen);
  const sessions = useApp((s) => s.sessions);
  const exceptions = useApp((s) => s.exceptions);
  const resetAll = useApp((s) => s.resetAll);

  const attention = sessions.filter(isAttention).length;
  const openExceptions = exceptions.filter((e) => e.status === "open").length;

  const badgeFor = (id: ScreenId): { n: number; tone: "orange" | "rose" } | null => {
    if (id === "agent" && attention > 0) return { n: attention, tone: "orange" };
    if (id === "exceptions" && openExceptions > 0) return { n: openExceptions, tone: "rose" };
    return null;
  };

  const render = () => {
    switch (screen) {
      case "overview":
        return <Overview />;
      case "patient":
        return <PatientSession />;
      case "consent":
        return <ConsentCenter />;
      case "agent":
        return <AgentWorkspace />;
      case "exceptions":
        return <ExceptionQueue />;
      case "board":
        return <DownstreamBoard />;
      case "builder":
        return <IntakeBuilder />;
      case "rules":
        return <RulesConsole />;
      case "audit":
        return <AuditQuality />;
      default:
        return <Overview />;
    }
  };

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[232px] shrink-0 flex-col bg-brand-950 lg:flex">
        <div className="border-b border-white/8 px-5 py-5">
          <BrandMark />
        </div>
        <nav className="scroll-thin flex-1 overflow-y-auto px-3 py-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="mb-4">
              <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-200/45">
                {group.label}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = screen === item.id;
                  const badge = badgeFor(item.id);
                  return (
                    <button
                      key={item.id}
                      onClick={() => setScreen(item.id)}
                      className={cx("nav-item", active && "nav-item-active")}
                      aria-current={active ? "page" : undefined}
                    >
                      <Icon className={cx("h-4 w-4 shrink-0", active ? "text-brand-200" : "text-brand-100/55")} />
                      <span className="flex-1 truncate">{item.label}</span>
                      {badge && (
                        <span
                          className={cx(
                            "rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none",
                            badge.tone === "orange"
                              ? "bg-orange-500/90 text-white"
                              : "bg-rose-500/90 text-white"
                          )}
                        >
                          {badge.n}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
        <div className="border-t border-white/8 px-4 py-4">
          <button
            onClick={resetAll}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/12 px-3 py-2 text-[12px] font-semibold text-brand-100/80 transition-colors hover:bg-white/6 hover:text-white"
            title="Rebuild the simulated dataset and demo sessions"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset demo data
          </button>
          <p className="mt-3 text-[10.5px] leading-relaxed text-brand-200/45">
            Simulated data only · no real PHI · not a medical device. Built from PDD v0.4 (Dec 2026).
          </p>
        </div>
      </aside>

      {/* Main column */}
      <div className="min-w-0 flex-1">
        {/* Mobile nav */}
        <div className="sticky top-0 z-30 border-b border-line bg-brand-950 lg:hidden">
          <div className="flex items-center gap-3 px-4 py-3">
            <BrandMark compact />
            <button
              onClick={resetAll}
              className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-brand-100/85"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>
          <div className="scroll-thin flex gap-1 overflow-x-auto px-3 pb-2.5">
            {NAV_GROUPS.flatMap((g) => g.items).map((item) => {
              const Icon = item.icon;
              const active = screen === item.id;
              const badge = badgeFor(item.id);
              return (
                <button
                  key={item.id}
                  onClick={() => setScreen(item.id)}
                  className={cx(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium transition-colors",
                    active ? "bg-white/12 text-white" : "text-brand-100/65 hover:text-white"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                  {badge && (
                    <span className="rounded-full bg-orange-500 px-1.5 text-[10px] font-bold text-white">
                      {badge.n}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <main className="mx-auto max-w-[1380px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {render()}
          <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-[11px] text-faint">
            <span>IntakeMe prototype · PDD v0.4 · simulated data, no backend</span>
            <span>MIT License · built with React + Vite + Tailwind</span>
          </footer>
        </main>
      </div>
      <AgendaCard />
      <FakeCursor />
      <DemoControlBar />
    </div>
  );
}
