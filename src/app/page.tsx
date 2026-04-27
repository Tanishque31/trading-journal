import Link from "next/link";
import {
  TrendingUp,
  BookOpen,
  BarChart2,
  ShieldCheck,
  ArrowRight,
  Zap,
  Target,
  LineChart,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/Navbar";
import { createServerSupabase } from "@/lib/supabase-server";

async function getGlobalStats(userId?: string) {
  const supabase = await createServerSupabase();
  let query = supabase.from("trades").select("pnl, side");

  if (userId) {
    query = query.eq("user_id", userId);
  }

  const { data: trades } = await query;

  if (!trades || trades.length === 0) {
    return {
      winRate: "0.0%",
      totalTrades: "0",
      pnl: "$0.00",
      profitFactor: "0.00",
    };
  }

  const total = trades.length;
  const closedTrades = trades.filter((t) => t.pnl !== null);
  const winningTrades = closedTrades.filter((t) => (t.pnl ?? 0) > 0);
  const winRate =
    closedTrades.length > 0
      ? ((winningTrades.length / closedTrades.length) * 100).toFixed(1)
      : "0.0";

  const totalPnl = closedTrades.reduce((sum, t) => sum + (t.pnl ?? 0), 0);
  
  const grossProfits = closedTrades
    .filter((t) => (t.pnl ?? 0) > 0)
    .reduce((sum, t) => sum + (t.pnl ?? 0), 0);
  const grossLosses = Math.abs(
    closedTrades
      .filter((t) => (t.pnl ?? 0) < 0)
      .reduce((sum, t) => sum + (t.pnl ?? 0), 0)
  );
  const profitFactor = grossLosses > 0 ? (grossProfits / grossLosses).toFixed(2) : grossProfits > 0 ? "∞" : "0.00";

  return {
    winRate: `${winRate}%`,
    totalTrades: total.toString(),
    pnl: `${totalPnl >= 0 ? "+" : ""}$${totalPnl.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
    profitFactor: profitFactor,
  };
}


const stats = [
  { label: "Win Rate", value: "68.4%", change: "+3.2%", up: true },
  { label: "Total Trades", value: "1,247", change: "+24 this week", up: true },
  { label: "Profit Factor", value: "2.41", change: "+0.18", up: true },
  { label: "Max Drawdown", value: "4.7%", change: "-0.5%", up: false },
];

const features = [
  {
    icon: BookOpen,
    title: "Trade Logging",
    description:
      "Capture every entry and exit with rich metadata — screenshots, notes, emotions, and market conditions.",
  },
  {
    icon: BarChart2,
    title: "Performance Analytics",
    description:
      "Visualise your P&L curves, win rates, R-multiples and drawdowns with interactive charts.",
  },
  {
    icon: Target,
    title: "Strategy Tagging",
    description:
      "Tag trades by strategy and session to instantly see which setups perform best for you.",
  },
  {
    icon: ShieldCheck,
    title: "Risk Management",
    description:
      "Track your risk per trade and ensure you stay within your daily and weekly loss limits.",
  },
  {
    icon: LineChart,
    title: "Equity Curve",
    description:
      "Monitor your account growth and identify periods of peak performance or over-trading.",
  },
  {
    icon: Zap,
    title: "AI Insights",
    description:
      "Get pattern-driven insights about your best trading hours, days, and conditions.",
  },
];

export default async function HomePage() {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  
  const liveStats = await getGlobalStats(user?.id);

  const displayStats = [
    { label: "Win Rate", value: liveStats.winRate, change: "Live Data", up: true },
    { label: "Total Trades", value: liveStats.totalTrades, change: "All Time", up: true },
    { label: "Realised P&L", value: liveStats.pnl, change: "Net Portfolio", up: liveStats.pnl.startsWith("+") },
    { label: "Profit Factor", value: liveStats.profitFactor, change: "Efficiency", up: parseFloat(liveStats.profitFactor) > 1.5 || liveStats.profitFactor === "∞" },
  ];

  return (
    <main className="flex flex-col min-h-screen">
      <Navbar />

      {/* ── Hero ── */}
      <section className="relative flex-1 flex items-center justify-center overflow-hidden">
        {/* Animated gradient orbs */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute -top-40 -left-40 h-[600px] w-[600px] rounded-full bg-primary/10 blur-3xl animate-pulse" />
          <div className="absolute -bottom-40 -right-40 h-[500px] w-[500px] rounded-full bg-chart-4/10 blur-3xl animate-pulse [animation-delay:1.5s]" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[400px] w-[400px] rounded-full bg-chart-1/5 blur-2xl animate-pulse [animation-delay:0.75s]" />
        </div>

        {/* Subtle grid */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(oklch(1 0 0 / 3%) 1px, transparent 1px), linear-gradient(90deg, oklch(1 0 0 / 3%) 1px, transparent 1px)",
            backgroundSize: "60px 60px",
          }}
        />

        <div className="relative z-10 max-w-5xl mx-auto px-6 py-28 text-center">
          {/* Badge */}
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-xs font-medium text-primary mb-8">
            <Zap className="h-3.5 w-3.5" />
            Now with AI-powered trade insights
          </span>

          <h1 className="text-5xl md:text-7xl font-bold tracking-tight leading-[1.08] mb-6">
            Hello, Trader. 👋
            <br />
            <span className="bg-gradient-to-r from-primary via-chart-1 to-chart-4 bg-clip-text text-transparent">
              Master Your Edge.
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-lg md:text-xl text-muted-foreground mb-10 leading-relaxed">
            Your professional trading journal — log trades, review performance,
            and systematically improve your results over time.
          </p>

          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href={user ? "/dashboard" : "/login"}
              className="inline-flex items-center gap-2 h-9 px-8 rounded-lg bg-primary text-primary-foreground text-base font-medium shadow-lg shadow-primary/20 transition-opacity hover:opacity-90"
            >
              {user ? "Go to Dashboard" : "Start Journaling"} <ArrowRight className="h-4 w-4" />
            </Link>
            {!user && (
              <Link
                href="/login"
                className="inline-flex items-center gap-2 h-9 px-8 rounded-lg border border-border/80 bg-background text-foreground text-base font-medium transition-colors hover:bg-muted"
              >
                View Demo
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* ── Stats strip ── */}
      <section id="stats" className="border-y border-border/60 bg-card/40">
        <div className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-2 md:grid-cols-4 gap-6">
          {displayStats.map((s) => (
            <div
              key={s.label}
              className="flex flex-col items-center text-center gap-1 p-4"
            >
              <span className="text-3xl font-bold tracking-tight">{s.value}</span>
              <span className="text-sm text-muted-foreground">{s.label}</span>
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                  s.up
                    ? "bg-chart-1/15 text-chart-1"
                    : "bg-destructive/15 text-destructive"
                }`}
              >
                {s.change}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="max-w-7xl mx-auto px-6 py-24">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
            Everything you need to{" "}
            <span className="text-primary">trade better</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Built for serious traders who want to turn their raw trade data into
            a competitive advantage.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="group relative rounded-2xl border border-border/60 bg-card p-6 transition-all duration-300 hover:border-primary/40 hover:bg-card/80 hover:shadow-lg hover:shadow-primary/5"
              >
                <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:bg-primary/20 transition-colors">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold text-base mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {f.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="border-t border-border/60 bg-card/30">
        <div className="max-w-3xl mx-auto px-6 py-20 text-center">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
            Ready to level up your trading?
          </h2>
          <p className="text-muted-foreground mb-8 text-lg">
            Join thousands of traders who keep their edge sharp with consistent
            journaling.
          </p>
          <Link
            href={user ? "/dashboard" : "/login"}
            className="inline-flex items-center gap-2 h-9 px-10 rounded-lg bg-primary text-primary-foreground text-base font-medium shadow-xl shadow-primary/25 transition-opacity hover:opacity-90"
          >
            {user ? "Back to Dashboard" : "Create Free Account"} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-border/60 py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            <span>
              Trading<span className="text-primary">Journal</span>
            </span>
          </div>
          <span>© {new Date().getFullYear()} TradingJournal. All rights reserved.</span>
        </div>
      </footer>
    </main>
  );
}
