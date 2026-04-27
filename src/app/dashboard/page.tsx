"use client";

import { useEffect, useState, useTransition } from "react";
import {
  TrendingUp,
  TrendingDown,
  PlusCircle,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  Hash,
  DollarSign,
  Layers,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase";

// ─── Types ───────────────────────────────────────────────────────────────────

type Side = "BUY" | "SELL";

interface Trade {
  id: string | number;
  symbol: string;
  side: Side;
  entry_price: number;
  exit_price?: number | null;
  quantity: number;
  created_at: string;
  pnl?: number | null;
  status?: string | null;
}

interface FormState {
  symbol: string;
  side: Side;
  entry_price: string;
  exit_price: string;
  quantity: string;
}

interface Toast {
  type: "success" | "error";
  message: string;
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  accent?: "green" | "red" | "neutral";
}) {
  const accentCls =
    accent === "green"
      ? "text-chart-1"
      : accent === "red"
        ? "text-destructive"
        : "text-muted-foreground";

  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 flex items-start gap-4">
      <div className="rounded-xl bg-primary/10 p-2.5 text-primary shrink-0">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground mb-0.5 truncate">{label}</p>
        <p className={cn("text-xl font-bold tracking-tight", accentCls)}>
          {value}
        </p>
      </div>
    </div>
  );
}

function SideToggle({
  value,
  onChange,
}: {
  value: Side;
  onChange: (s: Side) => void;
}) {
  return (
    <div
      id="side-toggle"
      role="group"
      aria-label="Trade side"
      className="grid grid-cols-2 rounded-xl overflow-hidden border border-border/60 h-10"
    >
      {(["BUY", "SELL"] as Side[]).map((s) => (
        <button
          key={s}
          type="button"
          aria-pressed={value === s}
          onClick={() => onChange(s)}
          className={cn(
            "flex items-center justify-center gap-1.5 text-sm font-semibold transition-all duration-200",
            s === "BUY"
              ? value === "BUY"
                ? "bg-chart-1 text-black"
                : "bg-card text-muted-foreground hover:text-chart-1"
              : value === "SELL"
                ? "bg-destructive text-white"
                : "bg-card text-muted-foreground hover:text-destructive"
          )}
        >
          {s === "BUY" ? (
            <ArrowUpRight className="h-3.5 w-3.5" />
          ) : (
            <ArrowDownRight className="h-3.5 w-3.5" />
          )}
          {s}
        </button>
      ))}
    </div>
  );
}

function InputField({
  id,
  label,
  icon: Icon,
  ...props
}: {
  id: string;
  label: string;
  icon: React.ElementType;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-xs font-medium text-muted-foreground uppercase tracking-wider"
      >
        {label}
      </label>
      <div className="relative">
        <Icon className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
        <input
          id={id}
          className={cn(
            "w-full h-10 rounded-xl border border-border/60 bg-muted/30 pl-9 pr-3",
            "text-sm placeholder:text-muted-foreground/50 focus:outline-none",
            "focus:border-primary/60 focus:ring-2 focus:ring-primary/20 transition-all"
          )}
          {...props}
        />
      </div>
    </div>
  );
}

// ─── Dashboard Page ──────────────────────────────────────────────────────────

const EMPTY_FORM: FormState = {
  symbol: "",
  side: "BUY",
  entry_price: "",
  exit_price: "",
  quantity: "",
};

export default function DashboardPage() {
  const supabase = createClient();

  const [trades, setTrades] = useState<Trade[]>([]);
  const [loadingTrades, setLoadingTrades] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [toast, setToast] = useState<Toast | null>(null);
  const [isPending, startTransition] = useTransition();

  // ── Fetch trades ────────────────────────────────────────────────────────
  async function fetchTrades() {
    setLoadingTrades(true);
    setFetchError(null);
    const { data, error } = await supabase
      .from("trades")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      setFetchError(error.message);
    } else {
      setTrades((data as Trade[]) ?? []);
    }
    setLoadingTrades(false);
  }

  useEffect(() => {
    fetchTrades();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Show toast ─────────────────────────────────────────────────────────
  function showToast(type: "success" | "error", message: string) {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  }

  // ── Submit form ─────────────────────────────────────────────────────────
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const entryPrice = parseFloat(form.entry_price);
    const quantity = parseFloat(form.quantity);
    const exitPrice = form.exit_price !== "" ? parseFloat(form.exit_price) : null;

    if (!form.symbol.trim()) {
      showToast("error", "Symbol is required.");
      return;
    }
    if (isNaN(entryPrice) || entryPrice <= 0) {
      showToast("error", "Entry price must be a positive number.");
      return;
    }
    if (isNaN(quantity) || quantity <= 0) {
      showToast("error", "Quantity must be a positive number.");
      return;
    }
    if (exitPrice !== null && (isNaN(exitPrice) || exitPrice <= 0)) {
      showToast("error", "Exit price must be a positive number.");
      return;
    }

    // Calculate PnL when exit price is provided
    let pnl: number | null = null;
    if (exitPrice !== null) {
      pnl =
        form.side === "BUY"
          ? (exitPrice - entryPrice) * quantity
          : (entryPrice - exitPrice) * quantity;
    }

    startTransition(async () => {
      const { error } = await supabase.from("trades").insert({
        symbol: form.symbol.trim().toUpperCase(),
        side: form.side,
        entry_price: entryPrice,
        exit_price: exitPrice,
        quantity: quantity,
        pnl: pnl,
      });

      if (error) {
        showToast("error", error.message);
      } else {
        const pnlLabel =
          pnl !== null
            ? ` | PnL: ${pnl >= 0 ? "+" : ""}$${pnl.toFixed(2)}`
            : "";
        showToast(
          "success",
          `Trade logged: ${form.side} ${form.symbol.toUpperCase()}${pnlLabel}`
        );
        setForm(EMPTY_FORM);
        await fetchTrades();
      }
    });
  }

  // ── Live PnL preview ────────────────────────────────────────────────────
  function computePreviewPnl(): number | null {
    const entry = parseFloat(form.entry_price);
    const exit = parseFloat(form.exit_price);
    const qty = parseFloat(form.quantity);
    if (isNaN(entry) || isNaN(exit) || isNaN(qty) || qty <= 0 || entry <= 0 || exit <= 0)
      return null;
    return form.side === "BUY"
      ? (exit - entry) * qty
      : (entry - exit) * qty;
  }
  const previewPnl = computePreviewPnl();

  // ── Derived stats ───────────────────────────────────────────────────────
  const totalTrades = trades.length;
  const buys = trades.filter((t) => t.side === "BUY").length;
  const sells = trades.filter((t) => t.side === "SELL").length;
  const closedTrades = trades.filter((t) => t.pnl !== null && t.pnl !== undefined);
  const totalPnl = closedTrades.reduce((sum, t) => sum + (t.pnl ?? 0), 0);
  const totalPnlLabel =
    closedTrades.length === 0
      ? "—"
      : `${totalPnl >= 0 ? "+" : ""}$${totalPnl.toFixed(2)}`;

  return (
    <div className="min-h-screen bg-background">
      {/* ── Top bar ── */}
      <header className="sticky top-0 z-40 border-b border-border/60 backdrop-blur-md bg-background/80">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            <span className="font-semibold text-sm tracking-tight">
              Trading<span className="text-primary">Journal</span>
            </span>
            <span className="ml-2 rounded-full bg-primary/10 text-primary text-xs px-2.5 py-0.5 font-medium">
              Dashboard
            </span>
          </div>
          <Button
            id="refresh-trades-btn"
            variant="ghost"
            size="sm"
            onClick={fetchTrades}
            disabled={loadingTrades}
            className="gap-1.5 text-xs"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", loadingTrades && "animate-spin")}
            />
            Refresh
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        {/* ── Stat cards ── */}
        <section aria-label="Summary statistics">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Trades"
              value={totalTrades}
              icon={Hash}
              accent="neutral"
            />
            <StatCard
              label="Buy Orders"
              value={buys}
              icon={ArrowUpRight}
              accent="green"
            />
            <StatCard
              label="Sell Orders"
              value={sells}
              icon={ArrowDownRight}
              accent="red"
            />
            <StatCard
              label="Realised PnL"
              value={totalPnlLabel}
              icon={TrendingDown}
              accent={
                closedTrades.length === 0
                  ? "neutral"
                  : totalPnl >= 0
                    ? "green"
                    : "red"
              }
            />
          </div>
        </section>

        {/* ── Main grid ── */}
        <div className="grid lg:grid-cols-[360px_1fr] gap-6 items-start">
          {/* ── Quick Log form ── */}
          <section
            aria-label="Quick Log a Trade"
            className="rounded-2xl border border-border/60 bg-card p-6 space-y-5"
          >
            <div className="flex items-center gap-2">
              <PlusCircle className="h-4 w-4 text-primary" />
              <h2 className="font-semibold text-sm">Quick Log</h2>
            </div>

            <form
              id="quick-log-form"
              onSubmit={handleSubmit}
              className="space-y-4"
              noValidate
            >
              {/* Side toggle */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Side
                </span>
                <SideToggle
                  value={form.side}
                  onChange={(s) => setForm((f) => ({ ...f, side: s }))}
                />
              </div>

              {/* Symbol */}
              <InputField
                id="trade-symbol"
                label="Symbol"
                icon={Hash}
                placeholder="e.g. AAPL, BTC"
                value={form.symbol}
                onChange={(e) =>
                  setForm((f) => ({ ...f, symbol: e.target.value }))
                }
                autoComplete="off"
                maxLength={20}
                required
              />

              {/* Entry Price */}
              <InputField
                id="trade-entry-price"
                label="Entry Price"
                icon={DollarSign}
                placeholder="0.00"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={form.entry_price}
                onChange={(e) =>
                  setForm((f) => ({ ...f, entry_price: e.target.value }))
                }
                required
              />

              {/* Exit Price (optional) */}
              <InputField
                id="trade-exit-price"
                label="Exit Price (optional)"
                icon={DollarSign}
                placeholder="0.00"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={form.exit_price}
                onChange={(e) =>
                  setForm((f) => ({ ...f, exit_price: e.target.value }))
                }
              />

              {/* Quantity */}
              <InputField
                id="trade-quantity"
                label="Quantity"
                icon={Layers}
                placeholder="0"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={form.quantity}
                onChange={(e) =>
                  setForm((f) => ({ ...f, quantity: e.target.value }))
                }
                required
              />

              {/* Live PnL preview */}
              {previewPnl !== null && (
                <div
                  className={cn(
                    "flex items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold border",
                    previewPnl >= 0
                      ? "bg-chart-1/10 border-chart-1/30 text-chart-1"
                      : "bg-destructive/10 border-destructive/30 text-destructive"
                  )}
                >
                  <span className="text-xs font-medium uppercase tracking-wider opacity-70">
                    Estimated P&amp;L
                  </span>
                  <span>
                    {previewPnl >= 0 ? "+" : ""}${previewPnl.toFixed(2)}
                  </span>
                </div>
              )}

              <Button
                id="log-trade-submit-btn"
                type="submit"
                disabled={isPending}
                className={cn(
                  "w-full gap-2 mt-1 transition-all",
                  form.side === "SELL" &&
                    "bg-destructive text-white hover:bg-destructive/90"
                )}
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Logging…
                  </>
                ) : (
                  <>
                    {form.side === "BUY" ? (
                      <ArrowUpRight className="h-4 w-4" />
                    ) : (
                      <ArrowDownRight className="h-4 w-4" />
                    )}
                    Log {form.side} Trade
                  </>
                )}
              </Button>
            </form>

            {/* Toast notification */}
            {toast && (
              <div
                role="status"
                aria-live="polite"
                className={cn(
                  "flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium",
                  toast.type === "success"
                    ? "bg-chart-1/15 text-chart-1"
                    : "bg-destructive/15 text-destructive"
                )}
              >
                {toast.type === "success" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                {toast.message}
              </div>
            )}
          </section>

          {/* ── Trade History table ── */}
          <section aria-label="Trade History">
            <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
              {/* Table header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-border/60">
                <h2 className="font-semibold text-sm flex items-center gap-2">
                  <Clock className="h-4 w-4 text-primary" />
                  Trade History
                </h2>
                {!loadingTrades && (
                  <span className="text-xs text-muted-foreground">
                    {trades.length} record{trades.length !== 1 ? "s" : ""}
                  </span>
                )}
              </div>

              {/* Loading state */}
              {loadingTrades && (
                <div className="flex items-center justify-center py-16 gap-2 text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                  <span className="text-sm">Loading trades…</span>
                </div>
              )}

              {/* Error state */}
              {!loadingTrades && fetchError && (
                <div className="flex flex-col items-center justify-center py-16 gap-3 text-destructive">
                  <AlertCircle className="h-8 w-8" />
                  <p className="text-sm font-medium">Failed to load trades</p>
                  <p className="text-xs text-muted-foreground max-w-sm text-center">
                    {fetchError}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={fetchTrades}
                    className="mt-1"
                  >
                    Try again
                  </Button>
                </div>
              )}

              {/* Empty state */}
              {!loadingTrades && !fetchError && trades.length === 0 && (
                <div className="flex flex-col items-center justify-center py-16 gap-3">
                  <TrendingUp className="h-10 w-10 text-muted-foreground/30" />
                  <p className="text-sm font-medium text-muted-foreground">
                    No trades yet
                  </p>
                  <p className="text-xs text-muted-foreground/70">
                    Log your first trade using the Quick Log panel.
                  </p>
                </div>
              )}

              {/* Table */}
              {!loadingTrades && !fetchError && trades.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm" id="trade-history-table">
                    <thead>
                      <tr className="border-b border-border/40 bg-muted/20">
                        {[
                          "Symbol",
                          "Side",
                          "Entry Price",
                          "Exit Price",
                          "Quantity",
                          "Notional",
                          "P&L",
                          "Status",
                          "Date",
                        ].map((col) => (
                          <th
                            key={col}
                            className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap"
                          >
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/30">
                      {trades.map((trade) => {
                        const notional = trade.entry_price * trade.quantity;
                        const isBuy = trade.side === "BUY";
                        const date = new Date(trade.created_at);

                        return (
                          <tr
                            key={trade.id}
                            className="hover:bg-muted/20 transition-colors group"
                          >
                            {/* Symbol */}
                            <td className="px-4 py-3.5 font-semibold tracking-wide font-mono">
                              {trade.symbol}
                            </td>

                            {/* Side badge */}
                            <td className="px-4 py-3.5">
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                                  isBuy
                                    ? "bg-chart-1/15 text-chart-1"
                                    : "bg-destructive/15 text-destructive"
                                )}
                              >
                                {isBuy ? (
                                  <ArrowUpRight className="h-3 w-3" />
                                ) : (
                                  <ArrowDownRight className="h-3 w-3" />
                                )}
                                {trade.side}
                              </span>
                            </td>

                            {/* Entry Price */}
                            <td className="px-4 py-3.5 font-mono text-foreground">
                              ${trade.entry_price.toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 6,
                              })}
                            </td>

                            {/* Exit Price */}
                            <td className="px-4 py-3.5 font-mono text-muted-foreground">
                              {trade.exit_price != null
                                ? `$${trade.exit_price.toLocaleString(undefined, {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 6,
                                  })}`
                                : <span className="text-muted-foreground/40">—</span>}
                            </td>

                            {/* Quantity */}
                            <td className="px-4 py-3.5 font-mono text-muted-foreground">
                              {trade.quantity.toLocaleString()}
                            </td>

                            {/* Notional */}
                            <td className="px-4 py-3.5 font-mono text-foreground">
                              ${notional.toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </td>

                            {/* P&L */}
                            <td className="px-4 py-3.5 font-mono font-semibold">
                              {trade.pnl != null ? (
                                <span
                                  className={cn(
                                    "inline-flex items-center gap-1",
                                    trade.pnl >= 0
                                      ? "text-chart-1"
                                      : "text-destructive"
                                  )}
                                >
                                  {trade.pnl >= 0 ? (
                                    <TrendingUp className="h-3 w-3" />
                                  ) : (
                                    <TrendingDown className="h-3 w-3" />
                                  )}
                                  {trade.pnl >= 0 ? "+" : ""}${Math.abs(trade.pnl).toLocaleString(undefined, {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  })}
                                </span>
                              ) : (
                                <span className="text-muted-foreground/40">—</span>
                              )}
                            </td>

                            {/* Status */}
                            <td className="px-4 py-3.5">
                              {trade.status ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary text-xs px-2.5 py-0.5 font-medium capitalize">
                                  {trade.status}
                                </span>
                              ) : (
                                <span className="text-muted-foreground/40 text-xs">
                                  —
                                </span>
                              )}
                            </td>

                            {/* Date */}
                            <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">
                              <time dateTime={trade.created_at}>
                                {date.toLocaleDateString(undefined, {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                })}
                                <span className="block text-muted-foreground/50 mt-0.5">
                                  {date.toLocaleTimeString(undefined, {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </span>
                              </time>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
