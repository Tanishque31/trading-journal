"use client";

import { useEffect, useState, useTransition, useMemo } from "react";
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
  LogOut,
  User,
  Check,
  ChevronsUpDown,
  Search,
  Trash2,
  ChevronLeft,
  ChevronRight,
  FilterX,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase";
import { Navbar } from "@/components/Navbar";
import { getMultiplier, SUPPORTED_SYMBOLS } from "@/lib/multipliers";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from "recharts";
import { 
  MessageSquareText,
  Percent,
  ShieldAlert,
  Calculator,
  ChevronDown,
  ArrowRight,
  Calendar,
  Target,
  Brain,
  History,
  Download,
  LayoutDashboard,
  LineChart,
  UserCheck,
  X,
  Upload,
  ExternalLink,
  Info,
  Camera
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

// ─── Constants ───────────────────────────────────────────────────────────────

const LOT_SIZES: Record<string, number> = {
  NIFTY: 65,
  BANKNIFTY: 30,
  FINNIFTY: 60,
  SENSEX: 20,
  CRUDEOIL: 100,
  NATURALGAS: 1250,
  GOLD: 1,
};

// TRADING_CHARGE removed — all P&L is now Gross (no deductions).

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
  strategy?: string;
  emotions?: string[];
  grade?: string;
  notes?: string;
  image_url?: string | null;
  post_review?: string | null;
}

interface FormState {
  symbol: string;
  side: Side;
  entry_price: string;
  exit_price: string;
  quantity: string;
  strategy: string;
  psychology: string;
  emotions: string[];
  grade: string;
  notes: string;
  image_file: File | null;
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
    <div className="rounded-2xl border border-border/60 bg-card p-5 flex items-start gap-4 shadow-sm hover:border-primary/20 transition-all">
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


function InsightsChart({ data, xKey, label }: { data: any[], xKey: string, label: string }) {
  if (data.length === 0 || data.every(d => d.pnl === 0)) {
    return (
      <div className="h-[200px] flex items-center justify-center border border-border/40 rounded-2xl bg-muted/5">
        <p className="text-[10px] text-muted-foreground uppercase tracking-widest opacity-40">No {label} data yet</p>
      </div>
    );
  }

  return (
    <div className="h-[220px] w-full mt-4">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: 20, bottom: 25 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border) / 0.15)" />
          <XAxis 
            dataKey={xKey}
            axisLine={{ stroke: 'hsl(var(--muted-foreground))', strokeOpacity: 0.5 }}
            tickLine={{ stroke: 'hsl(var(--muted-foreground))', strokeOpacity: 0.3 }}
            tick={{ fontSize: 10, fill: 'hsl(var(--foreground))', opacity: 0.7 }}
            dy={6}
          />
          <YAxis 
            axisLine={{ stroke: 'hsl(var(--muted-foreground))', strokeOpacity: 0.5 }}
            tickLine={{ stroke: 'hsl(var(--muted-foreground))', strokeOpacity: 0.3 }}
            domain={['auto', 'auto']}
            tick={{ fontSize: 10, fill: 'hsl(var(--foreground))', opacity: 0.7 }}
            tickFormatter={(v) => `₹${v >= 1000 || v <= -1000 ? `${(v/1000).toFixed(1)}k` : v}`}
            width={60}
          />
          <Tooltip 
            contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px", fontSize: "11px" }}
            cursor={{ fill: "hsl(var(--primary) / 0.05)" }}
            formatter={(val) => [`₹${Number(val ?? 0).toFixed(2)}`, 'P&L']}
          />
          <ReferenceLine y={0} stroke="hsl(var(--muted-foreground))" strokeOpacity={0.4} />
          <Bar dataKey="pnl" radius={[4, 4, 0, 0]} barSize={32}>
            {data.map((entry, index) => (
              <Cell 
                key={`cell-${index}`} 
                fill={entry.pnl >= 0 ? "#10b981" : "#f43f5e"} 
                fillOpacity={0.85} 
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function EquityChart({ data }: { data: any[] }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, [data]);

  if (!mounted) {
    return <div className="h-[350px] w-full bg-card/20 animate-pulse rounded-2xl" />;
  }

  const pnlValues = data.map(d => d.cumulativePnl);
  const max = Math.max(...pnlValues, 0);
  const min = Math.min(...pnlValues, 0);
  const off = max + Math.abs(min) === 0 ? 0 : (max / (max + Math.abs(min))) * 100;

  return (
    <div className="h-[350px] min-h-[300px] w-full mt-4">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="splitColor" x1="0" y1="0" x2="0" y2="1">
              <stop offset={`${off}%`} stopColor="#10b981" stopOpacity={0.6} />
              <stop offset={`${off}%`} stopColor="#ef4444" stopOpacity={0.6} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={true} stroke="hsl(var(--border) / 0.2)" />
          <XAxis 
            dataKey="date" 
            axisLine={true}
            tickLine={true}
            tick={{ fontSize: 10, fill: "hsl(var(--foreground))" }}
            minTickGap={30}
          />
          <YAxis 
            axisLine={true}
            tickLine={true}
            tick={{ fontSize: 10, fill: "hsl(var(--foreground))" }}
            tickFormatter={(value) => `${value >= 0 ? "+" : ""}${value}`}
          />
          <Tooltip 
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const d = payload[0].payload;
                return (
                  <div className="bg-card border border-border rounded-xl p-3 shadow-xl text-[11px] space-y-1">
                    <p className="text-muted-foreground font-medium">{d.fullDate}</p>
                    <p className="text-foreground font-bold">Symbol: {d.symbol}</p>
                    <p className={cn("font-black text-xs", d.cumulativePnl >= 0 ? "text-chart-1" : "text-destructive")}>
                      Equity: {d.cumulativePnl >= 0 ? "+" : ""}${d.cumulativePnl.toLocaleString()}
                    </p>
                  </div>
                );
              }
              return null;
            }}
          />
          <Area 
            type="monotone" 
            dataKey="cumulativePnl" 
            stroke="#10b981" 
            strokeWidth={3}
            fillOpacity={1} 
            fill="url(#splitColor)" 
            animationDuration={1000}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}


function PerformanceOverview({ trades }: { trades: Trade[] }) {
  const now = new Date();

  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const closedTrades = trades.filter(t => t.pnl != null);

  const dailyPnl = closedTrades
    .filter(t => new Date(t.created_at) >= startOfDay)
    .reduce((s, t) => s + (t.pnl ?? 0), 0);

  const weeklyPnl = closedTrades
    .filter(t => new Date(t.created_at) >= startOfWeek)
    .reduce((s, t) => s + (t.pnl ?? 0), 0);

  const monthlyPnl = closedTrades
    .filter(t => new Date(t.created_at) >= startOfMonth)
    .reduce((s, t) => s + (t.pnl ?? 0), 0);

  const fmt = (v: number) =>
    `${v >= 0 ? '+' : ''}₹${Math.abs(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const cards = [
    { label: 'Daily P&L', value: dailyPnl, icon: TrendingUp },
    { label: 'Weekly P&L', value: weeklyPnl, icon: Calendar },
    { label: 'Monthly P&L', value: monthlyPnl, icon: Layers },
  ];

  return (
    <div className="rounded-2xl border border-border/60 bg-card p-6 space-y-4">
      <div className="flex items-center gap-2">
        <TrendingUp className="h-4 w-4 text-primary" />
        <h2 className="font-semibold text-sm">Performance Statistics</h2>
      </div>
      <div className="space-y-3">
        {cards.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="flex items-center justify-between p-4 rounded-xl bg-muted/50 border border-border/40"
          >
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-primary/10 p-2">
                <Icon className="h-3.5 w-3.5 text-primary" />
              </div>
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                {label}
              </span>
            </div>
            <span
              className={cn(
                'text-sm font-black font-mono',
                value > 0 ? 'text-emerald-500' : value < 0 ? 'text-rose-500' : 'text-muted-foreground'
              )}
            >
              {fmt(value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SymbolCombobox({
  value,
  onChange,
}: {
  value: string;
  onChange: (val: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
        Symbol
      </label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger className="group/button inline-flex shrink-0 items-center justify-between rounded-xl border border-border/60 bg-muted/30 h-10 w-full px-3 text-sm font-normal transition-all outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/20">
          <div className="flex items-center gap-2">
            <Hash className="h-3.5 w-3.5 text-muted-foreground" />
            {value
              ? SUPPORTED_SYMBOLS.find((s) => s.value === value)?.label || value
              : "Select symbol..."}
          </div>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </PopoverTrigger>

        <PopoverContent className="w-[312px] p-0" align="start">
          <Command className="bg-card">
            <CommandInput placeholder="Search symbol..." className="h-9" />
            <CommandList className="max-h-[300px]">
              <CommandEmpty>No symbol found.</CommandEmpty>
              <CommandGroup>
                {SUPPORTED_SYMBOLS.map((s) => (
                  <CommandItem
                    key={s.value}
                    value={s.label}
                    onSelect={() => {
                      onChange(s.value);
                      setOpen(false);
                    }}
                    className="flex items-center justify-between py-2.5"
                  >
                    <div className="flex flex-col">
                      <span className="font-medium">{s.label}</span>
                      <span className="text-[10px] text-muted-foreground uppercase tracking-tighter">
                        {s.value} • x{s.multiplier} Multiplier
                      </span>
                    </div>
                    <Check
                      className={cn(
                        "h-4 w-4 text-primary",
                        value === s.value ? "opacity-100" : "opacity-0"
                      )}
                    />
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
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

function TradeDetailModal({ 
  trade, 
  onClose, 
  onUpdate 
}: { 
  trade: Trade | null, 
  onClose: () => void,
  onUpdate: (id: string | number, updates: Partial<Trade>) => void
}) {
  const [review, setReview] = useState(trade?.post_review || "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (trade) setReview(trade.post_review || "");
  }, [trade]);

  if (!trade) return null;

  const saveReview = async (val: string) => {
    setReview(val);
    setSaving(true);
    const supabase = createClient();
    const { error } = await supabase.from('trades').update({ post_review: val }).eq('id', trade.id);
    if (!error) onUpdate(trade.id, { post_review: val });
    setTimeout(() => setSaving(false), 500);
  };

  return (
    <Dialog open={!!trade} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl p-0 overflow-hidden bg-card border-border/60 shadow-2xl rounded-3xl">
        <div className="max-h-[90vh] overflow-y-auto custom-scrollbar">
          {/* Top Section: Screenshot */}
          <div className="relative w-full aspect-video bg-muted/20 border-b border-border/40">
            {trade.image_url ? (
              <img src={trade.image_url} alt="Trade Screenshot" className="w-full h-full object-contain" />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground/30 gap-3">
                <Camera className="h-12 w-12" />
                <p className="text-sm font-bold uppercase tracking-widest">No Screenshot Available</p>
              </div>
            )}
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={onClose}
              className="absolute top-4 right-4 bg-background/50 hover:bg-background/80 backdrop-blur-md rounded-full h-10 w-10 border border-border/40"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          <div className="p-8 space-y-8">
            <div className="flex items-center justify-between border-b border-border/40 pb-6">
              <div>
                <h2 className="text-3xl font-black tracking-tighter flex items-center gap-3">
                  {trade.symbol}
                  <Badge className={cn("text-xs font-black px-3 py-0.5 rounded-full uppercase", trade.side === "BUY" ? "bg-chart-1/20 text-chart-1 border-chart-1/30" : "bg-destructive/20 text-destructive border-destructive/30")}>
                    {trade.side}
                  </Badge>
                </h2>
                <p className="text-sm text-muted-foreground mt-1 font-medium italic opacity-60">
                  {new Date(trade.created_at).toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' })}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest mb-1">Net Result</p>
                <p className={cn("text-4xl font-black font-mono", (trade.pnl || 0) >= 0 ? "text-chart-1" : "text-destructive")}>
                  {trade.pnl != null ? `${trade.pnl >= 0 ? "+" : ""}₹${Math.abs(trade.pnl).toFixed(2)}` : "—"}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Trade Specs */}
              <div className="space-y-4">
                <h3 className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2">
                  <Calculator className="h-3.5 w-3.5" /> Trade Specs
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { label: "Entry", value: `₹${trade.entry_price.toLocaleString()}` },
                    { label: "Exit", value: trade.exit_price ? `₹${trade.exit_price.toLocaleString()}` : "—" },
                    { label: "Quantity", value: trade.quantity.toLocaleString() },
                    { label: "Strategy", value: trade.strategy || "Manual" },
                  ].map(s => (
                    <div key={s.label} className="p-4 rounded-2xl bg-muted/10 border border-border/40 hover:border-primary/20 transition-colors">
                      <p className="text-[9px] font-black uppercase text-muted-foreground/60 mb-1">{s.label}</p>
                      <p className="text-sm font-bold tracking-tight">{s.value}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Psychology */}
              <div className="space-y-4">
                <h3 className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2">
                  <Brain className="h-3.5 w-3.5" /> Psychology
                </h3>
                <div className="p-6 rounded-2xl bg-muted/10 border border-border/40 space-y-6">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase text-muted-foreground">Trade Grade</span>
                    <div className={cn(
                      "h-10 w-10 rounded-xl flex items-center justify-center font-black text-xl border shadow-sm",
                      trade.grade === "A" ? "bg-chart-1/20 border-chart-1/40 text-chart-1" :
                      trade.grade === "B" ? "bg-primary/20 border-primary/40 text-primary" :
                      "bg-destructive/20 border-destructive/40 text-destructive"
                    )}>
                      {trade.grade || "B"}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <span className="text-[10px] font-black uppercase text-muted-foreground">Mindset Markers</span>
                    <div className="flex flex-wrap gap-2">
                      {trade.emotions?.map(emo => (
                        <Badge key={emo} className="bg-primary/10 text-primary border-primary/20 font-black text-[9px] uppercase px-3 py-1 rounded-lg">
                          {emo}
                        </Badge>
                      )) || <span className="text-xs text-muted-foreground/30 font-medium italic">No markers selected</span>}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Post-Trade Review */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2">
                  <MessageSquareText className="h-3.5 w-3.5" /> Post-Trade Review
                </h3>
                <span className="text-[9px] font-black uppercase text-muted-foreground/40 italic">
                  {saving ? "Autosaving Analysis..." : "Saved to Cloud"}
                </span>
              </div>
              <textarea 
                value={review}
                onChange={(e) => saveReview(e.target.value)}
                placeholder="Analyze your execution, emotions, and lessons learned..."
                className="w-full min-h-[180px] rounded-2xl border border-border/60 bg-muted/5 p-6 text-sm focus:outline-none focus:border-primary/60 resize-none italic placeholder:opacity-30 leading-relaxed"
              />
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Dashboard Page ──────────────────────────────────────────────────────────

const EMPTY_FORM: FormState = {
  symbol: "",
  side: "BUY",
  entry_price: "",
  exit_price: "",
  quantity: "",
  strategy: "Breakout",
  psychology: "Disciplined",
  emotions: [],
  grade: "B",
  notes: "",
  image_file: null,
};

export default function DashboardPage() {
  const router = useRouter();
  const supabase = createClient();

  const [user, setUser] = useState<any>(null);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loadingTrades, setLoadingTrades] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [dailyNote, setDailyNote] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  
  // Dashboard State
  const [activeTab, setActiveTab] = useState<"journal" | "analytics" | "psychology">("journal");
  const [viewDate, setViewDate] = useState(new Date());
  const [selectedDateFilter, setSelectedDateFilter] = useState<string | null>(null);

  // Detail Modal State
  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [toast, setToast] = useState<Toast | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
    };
    checkUser();
    fetchTrades();
    fetchDailyNote();
  }, [supabase.auth]);

  async function handleDelete(id: string | number) {
    if (!window.confirm("Are you sure you want to delete this trade?")) return;
    const { error } = await supabase.from("trades").delete().eq("id", id);
    if (error) showToast("error", error.message);
    else {
      showToast("success", "Trade deleted successfully.");
      await fetchTrades();
    }
  }

  async function fetchTrades() {
    setLoadingTrades(true);
    const { data, error } = await supabase
      .from("trades")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) setFetchError(error.message);
    else setTrades((data as Trade[]) ?? []);
    setLoadingTrades(false);
  }

  function exportToCSV() {
    if (trades.length === 0) return;
    const headers = ["Symbol", "Side", "Entry Price", "Exit Price", "Quantity", "P&L", "Strategy", "Grade", "Emotions", "Date"];
    const rows = trades.map(t => [
      t.symbol,
      t.side,
      t.entry_price,
      t.exit_price || "",
      t.quantity,
      t.pnl || 0,
      t.strategy || "",
      t.grade || "",
      (t.emotions || []).join(";"),
      new Date(t.created_at).toISOString()
    ]);
    
    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `trading_journal_export_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  const dailyPnlMap = useMemo(() => {
    const map: Record<string, number> = {};
    trades.forEach(t => {
      const d = new Date(t.created_at).toISOString().split('T')[0];
      map[d] = (map[d] || 0) + (t.pnl || 0);
    });
    return map;
  }, [trades]);

  const calendarDays = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      days.push({ day: i, dateStr });
    }
    return days;
  }, [viewDate]);

  const hourlyData = useMemo(() => {
    const hours: Record<number, number> = {};
    trades.forEach(t => {
      const date = t.created_at ? new Date(t.created_at) : new Date();
      const h = date.getHours();
      hours[h] = (hours[h] || 0) + (t.pnl || 0);
    });
    return Array.from({ length: 24 }, (_, i) => ({ hour: `${i}:00`, pnl: parseFloat((hours[i] || 0).toFixed(2)) }));
  }, [trades]);

  const weekdayData = useMemo(() => {
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const dayPnl: Record<number, number> = {};
    trades.forEach(t => {
      const date = t.created_at ? new Date(t.created_at) : new Date();
      const d = date.getDay();
      dayPnl[d] = (dayPnl[d] || 0) + (t.pnl || 0);
    });
    return dayNames.map((d, i) => ({ day: d, pnl: parseFloat((dayPnl[i] || 0).toFixed(2)) }));
  }, [trades]);

  const strategyStats = useMemo(() => {
    const stats: Record<string, { pnl: number, wins: number, total: number }> = {};
    trades.forEach(t => {
      const s = t.strategy || "Unknown";
      if (!stats[s]) stats[s] = { pnl: 0, wins: 0, total: 0 };
      stats[s].pnl += (t.pnl || 0);
      stats[s].total++;
      if ((t.pnl || 0) > 0) stats[s].wins++;
    });
    return Object.entries(stats).sort((a, b) => b[1].pnl - a[1].pnl);
  }, [trades]);

  const mistakeData = useMemo(() => {
    const mistakes: Record<string, number> = {};
    trades.forEach(t => {
      t.emotions?.forEach((e: string) => mistakes[e] = (mistakes[e] || 0) + (t.pnl || 0));
    });
    return Object.entries(mistakes).sort((a, b) => a[1] - b[1]);
  }, [trades]);

  const equityData = useMemo(() => {
    const sorted = [...trades].filter(t => t.pnl != null).sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    let cum = 0;
    const points = sorted.map(t => {
      cum += (t.pnl ?? 0);
      return { 
        date: new Date(t.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), 
        cumulativePnl: parseFloat(cum.toFixed(2)), 
        fullDate: new Date(t.created_at).toLocaleString(), 
        symbol: t.symbol 
      };
    });
    return [{ date: 'Start', cumulativePnl: 0, fullDate: 'Initial Balance', symbol: 'INIT' }, ...points];
  }, [trades]);

  async function fetchDailyNote() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const today = new Date().toISOString().split('T')[0];
    const { data } = await supabase.from('daily_logs').select('content').eq('user_id', user.id).eq('date', today).maybeSingle();
    if (data) setDailyNote(data.content);
  }

  async function saveDailyNote(content: string) {
    setDailyNote(content);
    setSavingNote(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase.from('daily_logs').upsert({ user_id: user.id, date: new Date().toISOString().split('T')[0], content }, { onConflict: 'user_id,date' });
    }
    setTimeout(() => setSavingNote(false), 800);
  }

  function showToast(type: "success" | "error", message: string) {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  }

  async function uploadImage(file: File) {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random()}.${fileExt}`;
    const { data, error } = await supabase.storage
      .from('trade-screenshots')
      .upload(fileName, file);

    if (error) throw error;

    const { data: { publicUrl } } = supabase.storage
      .from('trade-screenshots')
      .getPublicUrl(fileName);

    return publicUrl;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      let imageUrl = null;
      if (form.image_file) {
        setIsUploading(true);
        try {
          imageUrl = await uploadImage(form.image_file);
        } catch (err: any) {
          showToast("error", "Image upload failed: " + err.message);
        }
        setIsUploading(false);
      }

      const entry = parseFloat(form.entry_price);
      const qty = parseFloat(form.quantity);
      const exit = parseFloat(form.exit_price);
      const multiplier = getMultiplier(form.symbol);
      // Gross P&L — no brokerage/charge deductions
      const pnl = !isNaN(exit) ? (form.side === "BUY" ? (exit - entry) * qty * multiplier : (entry - exit) * qty * multiplier) : null;
      
      const { error } = await supabase.from("trades").insert({
        symbol: form.symbol.toUpperCase(),
        side: form.side,
        entry_price: entry,
        exit_price: isNaN(exit) ? null : exit,
        quantity: qty,
        strategy: form.strategy,
        psychology: form.psychology,
        notes: form.notes,
        grade: form.grade,
        emotions: form.emotions,
        image_url: imageUrl,
        pnl,
        user_id: user.id,
      });
      if (error) showToast("error", error.message);
      else { 
        showToast("success", "Trade logged"); 
        setForm(EMPTY_FORM); 
        await fetchTrades(); 
      }
    });
  }

  const totalTrades = trades.length;
  const closedTrades = trades.filter(t => t.pnl !== null);
  const totalPnl = closedTrades.reduce((s, t) => s + (t.pnl ?? 0), 0);
  const totalPnlLabel = `${totalPnl >= 0 ? "+" : ""}₹${Math.abs(totalPnl).toFixed(2)}`;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />

      <main className="max-w-[1600px] mx-auto px-6 py-8 space-y-8">
        {/* ── Summary Stats ── */}
        <section aria-label="Summary statistics">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Total Trades" value={totalTrades} icon={Hash} accent="neutral" />
            <div className={cn(
              "transition-all duration-500",
              totalPnl > 0 ? "shadow-[0_0_20px_rgba(16,185,129,0.15)]" : totalPnl < 0 ? "shadow-[0_0_20px_rgba(239,68,68,0.15)]" : ""
            )}>
              <StatCard label="Realised PnL" value={totalPnlLabel} icon={totalPnl >= 0 ? TrendingUp : TrendingDown} accent={totalPnl >= 0 ? "green" : "red"} />
            </div>
            <StatCard label="Win Rate" value={closedTrades.length > 0 ? `${((closedTrades.filter(t => (t.pnl ?? 0) > 0).length / closedTrades.length) * 100).toFixed(1)}%` : "0%"} icon={Target} accent="neutral" />
            <StatCard label="Profit Factor" value={(() => {
                const profits = closedTrades.filter(t => (t.pnl ?? 0) > 0).reduce((s, t) => s + (t.pnl ?? 0), 0);
                const losses = Math.abs(closedTrades.filter(t => (t.pnl ?? 0) < 0).reduce((s, t) => s + (t.pnl ?? 0), 0));
                return losses > 0 ? (profits / losses).toFixed(2) : "0.00";
              })()} icon={Layers} accent="neutral" />
          </div>
        </section>

        {/* ── Tabbed Navigation ── */}
        <div className="flex items-center gap-1 p-1 rounded-2xl bg-muted/20 border border-border/40 w-fit">
          {[
            { id: "journal", label: "Journal", icon: LayoutDashboard },
            { id: "analytics", label: "Analytics", icon: LineChart },
            { id: "psychology", label: "Psychology", icon: UserCheck },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                "flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest transition-all",
                activeTab === tab.id 
                  ? "bg-card text-primary shadow-sm border border-border/40" 
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/10"
              )}
            >
              <tab.icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── Tab Content ── */}
        <div className="grid grid-cols-1 gap-8">
          {activeTab === "journal" && (
            <div className="grid grid-cols-1 xl:grid-cols-[360px_360px_1fr] gap-6 items-start">
              <section className="space-y-6">
                <div className="rounded-2xl border border-border/60 bg-card p-6 space-y-5">
                  <div className="flex items-center gap-2">
                    <PlusCircle className="h-4 w-4 text-primary" />
                    <h2 className="font-semibold text-sm">Quick Log</h2>
                  </div>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <SideToggle value={form.side} onChange={(s) => setForm(f => ({ ...f, side: s }))} />
                    <SymbolCombobox 
                      value={form.symbol} 
                      onChange={(val) => setForm(f => ({ 
                        ...f, 
                        symbol: val, 
                        quantity: LOT_SIZES[val]?.toString() || f.quantity 
                      }))} 
                    />
                    <InputField id="ep" label="Entry Price" icon={DollarSign} value={form.entry_price} onChange={(e) => setForm(f => ({ ...f, entry_price: e.target.value }))} required />
                    <InputField id="xp" label="Exit Price" icon={DollarSign} value={form.exit_price} onChange={(e) => setForm(f => ({ ...f, exit_price: e.target.value }))} />
                    <InputField id="qt" label="Quantity" icon={Layers} value={form.quantity} onChange={(e) => setForm(f => ({ ...f, quantity: e.target.value }))} required />

                    {/* Strategy */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Strategy</label>
                      <div className="relative">
                        <Target className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                        <select
                          value={form.strategy}
                          onChange={(e) => setForm(f => ({ ...f, strategy: e.target.value }))}
                          className="w-full h-10 rounded-xl border border-border/60 bg-muted/30 pl-9 pr-3 text-sm appearance-none focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20 transition-all"
                        >
                          {["Breakout", "Scalp", "Trend", "Reversal"].map(s => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Psychology */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Psychology</label>
                      <div className="relative">
                        <Brain className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                        <select
                          value={form.psychology}
                          onChange={(e) => setForm(f => ({ ...f, psychology: e.target.value }))}
                          className="w-full h-10 rounded-xl border border-border/60 bg-muted/30 pl-9 pr-3 text-sm appearance-none focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20 transition-all"
                        >
                          {["Disciplined", "FOMO", "Anxious", "Calm"].map(p => (
                            <option key={p} value={p}>{p}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Notes */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Notes</label>
                      <textarea
                        value={form.notes}
                        onChange={(e) => setForm(f => ({ ...f, notes: e.target.value }))}
                        placeholder="Brief trade reflection..."
                        rows={3}
                        className="w-full rounded-xl border border-border/60 bg-muted/30 px-3 py-2.5 text-sm placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20 transition-all resize-none leading-relaxed"
                      />
                    </div>
                    
                    {/* Image Upload Field */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Trade Screenshot</label>
                      <div className="relative group/upload">
                        <input 
                          type="file" 
                          accept="image/*"
                          onChange={(e) => setForm(f => ({ ...f, image_file: e.target.files?.[0] || null }))}
                          className="hidden" 
                          id="trade-image"
                        />
                        <label 
                          htmlFor="trade-image"
                          className="flex flex-col items-center justify-center w-full h-24 rounded-2xl border-2 border-dashed border-border/40 bg-muted/5 hover:bg-muted/10 hover:border-primary/40 transition-all cursor-pointer overflow-hidden"
                        >
                          {form.image_file ? (
                            <div className="relative w-full h-full">
                              <img 
                                src={URL.createObjectURL(form.image_file)} 
                                className="w-full h-full object-cover opacity-60" 
                                alt="Preview"
                              />
                              <div className="absolute inset-0 flex items-center justify-center bg-background/20 backdrop-blur-[2px]">
                                <span className="text-[10px] font-black uppercase text-foreground bg-background/60 px-3 py-1 rounded-full border border-border/40 shadow-xl">
                                  Change Screenshot
                                </span>
                              </div>
                            </div>
                          ) : (
                            <>
                              <Camera className="h-5 w-5 text-muted-foreground/40 mb-2 group-hover/upload:scale-110 transition-transform" />
                              <span className="text-[10px] font-black uppercase text-muted-foreground/60">Attach Chart</span>
                            </>
                          )}
                        </label>
                      </div>
                    </div>

                    <Button type="submit" disabled={isPending || isUploading} className="w-full h-11">
                      {isPending || isUploading ? (
                        <div className="flex items-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>{isUploading ? "Uploading Screenshot..." : "Logging Trade..."}</span>
                        </div>
                      ) : `Log ${form.side} Trade`}
                    </Button>
                  </form>
                </div>
              </section>

              <section className="space-y-6">
                <PerformanceOverview trades={trades} />
              </section>

              <section className="space-y-6">
                <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
                  <div className="flex items-center justify-between px-5 py-4 border-b border-border/60">
                    <h2 className="font-semibold text-sm flex items-center gap-2">
                      <History className="h-4 w-4 text-primary" />
                      Recent History
                    </h2>
                    <Button onClick={exportToCSV} variant="outline" size="sm" className="h-8 gap-2 text-[10px] uppercase font-bold">
                      <Download className="h-3.5 w-3.5" /> CSV Export
                    </Button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/20 text-[10px] uppercase text-muted-foreground tracking-widest">
                        <tr>{["Date", "Symbol", "Side", "P&L", "Actions"].map(h => <th key={h} className="px-5 py-3 text-left font-bold">{h}</th>)}</tr>
                      </thead>
                      <tbody className="divide-y divide-border/40">
                        {trades.slice(0, 12).map(t => (
                          <tr key={t.id} onClick={() => setSelectedTrade(t)} className="hover:bg-muted/5 transition-colors cursor-pointer group">
                            <td className="px-5 py-3 text-[11px] text-muted-foreground whitespace-nowrap">
                              {new Date(t.created_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false })}
                            </td>
                            <td className="px-5 py-3 font-bold font-mono flex items-center gap-3">
                              {t.image_url && <Camera className="h-3 w-3 text-primary opacity-40" />}
                              {t.symbol}
                            </td>
                            <td className="px-5 py-3">
                              <span className={cn("px-2 py-0.5 rounded-full text-[9px] font-black border", t.side === "BUY" ? "bg-chart-1/10 text-chart-1 border-chart-1/20" : "bg-destructive/10 text-destructive border-destructive/20")}>
                                {t.side}
                              </span>
                            </td>
                            <td className={cn("px-5 py-3 font-mono font-bold", (t.pnl || 0) >= 0 ? "text-chart-1" : "text-destructive")}>
                              {t.pnl != null ? `${t.pnl >= 0 ? "+" : ""}₹${Math.abs(t.pnl).toFixed(2)}` : "—"}
                            </td>
                            <td className="px-5 py-3">
                              <Button variant="ghost" size="icon" onClick={() => handleDelete(t.id)} className="h-8 w-8 text-muted-foreground hover:text-destructive">
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            </div>
          )}

          {activeTab === "analytics" && (
            <div className="space-y-8">
              <div className="rounded-2xl border border-border/60 bg-card p-8 shadow-sm">
                <h2 className="font-semibold text-lg flex items-center gap-3 mb-6">
                  <TrendingUp className="h-5 w-5 text-primary" /> Equity Appreciation Curve
                </h2>
                <EquityChart data={equityData} />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="rounded-2xl border border-border/60 bg-card p-6">
                  <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-6 flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5" /> P&L by Hour
                  </h3>
                  <InsightsChart label="hourly" data={hourlyData} xKey="hour" />
                </div>
                <div className="rounded-2xl border border-border/60 bg-card p-6">
                  <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-6 flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5" /> P&L by Weekday
                  </h3>
                  <InsightsChart label="weekday" data={weekdayData} xKey="day" />
                </div>
              </div>

              <div className="rounded-2xl border border-border/60 bg-card p-6">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-6 flex items-center gap-2">
                  <Target className="h-3.5 w-3.5" /> Strategy Efficiency
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {strategyStats.map(([name, s]) => (
                    <div key={name} className="p-4 rounded-xl bg-muted/10 border border-border/40">
                      <p className="text-sm font-bold truncate">{name}</p>
                      <p className="text-[10px] text-muted-foreground mb-2">Win Rate: {((s.wins / s.total) * 100).toFixed(1)}%</p>
                      <p className={cn("text-lg font-black font-mono", s.pnl >= 0 ? "text-chart-1" : "text-destructive")}>
                        {s.pnl >= 0 ? "+" : ""}₹{Math.abs(s.pnl).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === "psychology" && (
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-8 items-start">
              <div className="space-y-8">
                <div className="rounded-2xl border border-border/60 bg-card p-6">
                  <h2 className="font-semibold text-sm flex items-center gap-2 mb-6">
                    <Brain className="h-4 w-4 text-primary" /> Mistake Auditor
                  </h2>
                  <div className="space-y-3">
                    {mistakeData.map(([name, pnl]) => (
                      <div key={name} className="flex items-center justify-between p-4 rounded-xl bg-muted/10 border border-border/40">
                        <span className="text-sm font-medium">{name}</span>
                        <span className={cn("text-sm font-bold font-mono", pnl >= 0 ? "text-chart-1" : "text-destructive")}>
                          {pnl >= 0 ? "+" : "-"}₹{Math.abs(pnl).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-border/60 bg-card p-6">
                  <h2 className="font-semibold text-sm flex items-center gap-2 mb-6 text-primary">
                    <MessageSquareText className="h-4 w-4" /> Daily Market Notes
                  </h2>
                  <textarea 
                    value={dailyNote}
                    onChange={(e) => saveDailyNote(e.target.value)}
                    placeholder="Reflect on today's session..."
                    className="w-full min-h-[300px] rounded-2xl border border-border/60 bg-muted/5 p-6 text-sm focus:outline-none focus:border-primary/60 resize-none italic"
                  />
                  <div className="flex justify-end mt-4">
                    <span className="text-[10px] uppercase font-black opacity-40">
                      {savingNote ? "Autosaving..." : "Synced to cloud"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-border/60 bg-card p-6 h-fit">
                <h2 className="font-semibold text-sm flex items-center gap-2 mb-6">
                  <Calendar className="h-4 w-4 text-primary" /> Monthly Heatmap
                </h2>
                <div className="grid grid-cols-7 gap-1.5">
                  {calendarDays.map((d, i) => {
                    if (!d) return <div key={i} className="h-10 rounded-lg bg-muted/5 opacity-20" />;
                    const pnl = dailyPnlMap[d.dateStr] || 0;
                    return (
                      <div key={d.dateStr} className={cn(
                        "h-10 rounded-lg flex items-center justify-center text-[10px] font-black border transition-all",
                        pnl > 0 ? "bg-chart-1/15 border-chart-1/30 text-chart-1" : 
                        pnl < 0 ? "bg-destructive/15 border-destructive/30 text-destructive" : 
                        "bg-muted/10 border-transparent text-muted-foreground/30"
                      )}>
                        {d.day}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <TradeDetailModal 
        trade={selectedTrade} 
        onClose={() => setSelectedTrade(null)} 
        onUpdate={(id, updates) => setTrades(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t))}
      />

      {/* Toast Notification */}
      {toast && (
        <div className={cn(
          "fixed bottom-6 right-6 z-50 flex items-center gap-3 px-6 py-4 rounded-2xl border shadow-2xl animate-in slide-in-from-bottom-5",
          toast.type === "success" ? "bg-card border-chart-1/40 text-chart-1" : "bg-card border-destructive/40 text-destructive"
        )}>
          {toast.type === "success" ? <CheckCircle2 className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
          <span className="text-sm font-bold">{toast.message}</span>
        </div>
      )}
    </div>
  );
}
