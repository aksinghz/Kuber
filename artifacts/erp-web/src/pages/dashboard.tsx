import { useApp } from "@/context/AppContext";
import { useGetDashboard } from "@workspace/api-client-react";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { formatCurrency, cn } from "@/lib/utils";
import {
  IndianRupee, TrendingUp, TrendingDown, Users, Package,
  AlertCircle, ShoppingCart, GripVertical, LayoutDashboard,
  ChevronRight
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Legend, LineChart, Line, ReferenceLine, TooltipProps
} from 'recharts';
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useCallback } from "react";
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors, DragEndEvent
} from "@dnd-kit/core";
import {
  SortableContext, useSortable, verticalListSortingStrategy, arrayMove
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Link } from "wouter";

type Period = "month" | "lastMonth" | "quarter";
const PERIOD_LABELS: Record<Period, string> = {
  month: "This Month",
  lastMonth: "Last Month",
  quarter: "This Quarter",
};

function CustomTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-popover border border-border rounded-xl shadow-xl p-3 text-sm min-w-[140px]">
      <p className="font-semibold text-foreground mb-2">{label}</p>
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="w-2 h-2 rounded-full inline-block" style={{ background: entry.color }} />
            {entry.name}
          </span>
          <span className="font-medium text-foreground">{formatCurrency(entry.value as number)}</span>
        </div>
      ))}
    </div>
  );
}

const WIDGET_CONFIG = [
  { id: "metrics", label: "Key Metrics" },
  { id: "chart", label: "Revenue Chart" },
  { id: "quickstats", label: "Quick Stats" },
  { id: "dues", label: "Pending Dues" },
  { id: "recentSales", label: "Recent Sales" },
];

function SortableWidget({ id, children, editMode }: { id: string; children: React.ReactNode; editMode: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };
  return (
    <div ref={setNodeRef} style={style} className="relative">
      {editMode && (
        <div
          {...attributes}
          {...listeners}
          className="absolute -top-2 -left-2 z-10 bg-primary text-white rounded-lg p-1.5 cursor-grab active:cursor-grabbing shadow-md"
        >
          <GripVertical className="w-4 h-4" />
        </div>
      )}
      {children}
    </div>
  );
}

export default function Dashboard() {
  const { activeCompanyId } = useApp();
  const [period] = useState<Period>("month");
  const [chartPeriod, setChartPeriod] = useState<Period>("month");
  const [editMode, setEditMode] = useState(false);
  const [widgetOrder, setWidgetOrder] = useState<string[]>(() => {
    const saved = localStorage.getItem("kuber_dashboard_widget_order");
    if (saved) {
      try { return JSON.parse(saved); } catch {}
    }
    return WIDGET_CONFIG.map(w => w.id);
  });

  const { data, isLoading } = useGetDashboard(activeCompanyId as number, { period }, {
    query: { enabled: !!activeCompanyId }
  });

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setWidgetOrder(prev => {
        const oldIdx = prev.indexOf(active.id as string);
        const newIdx = prev.indexOf(over.id as string);
        const next = arrayMove(prev, oldIdx, newIdx);
        localStorage.setItem("kuber_dashboard_widget_order", JSON.stringify(next));
        return next;
      });
    }
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-6 pb-10">
        <Skeleton className="h-12 w-64 rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-36 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-[400px] w-full rounded-2xl" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!data) return null;

  const chartData = data.monthlySales.map((sale) => {
    const expense = data.monthlyExpenses.find(e => e.month === sale.month);
    return {
      name: sale.month,
      Sales: sale.amount,
      Expenses: expense ? expense.amount : 0,
    };
  });

  const forecastData = [...chartData];
  if (forecastData.length >= 2) {
    const last = forecastData[forecastData.length - 1];
    const prev = forecastData[forecastData.length - 2];
    const trend = last.Sales - prev.Sales;
    forecastData.push({
      name: "Forecast",
      Sales: Math.max(0, last.Sales + trend),
      Expenses: 0,
    });
  }

  const widgets: Record<string, React.ReactNode> = {
    metrics: (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Net Profit"
          value={formatCurrency(data.netProfit)}
          subtitle="This month"
          icon={<IndianRupee className="w-14 h-14 text-primary" />}
          className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20"
          delay={0}
        />
        <StatCard
          title="Total Sales"
          value={formatCurrency(data.totalSales)}
          subtitle="This month"
          icon={<TrendingUp className="w-14 h-14 text-emerald-500" />}
          className="bg-gradient-to-br from-emerald-500/5 to-emerald-500/10 border-emerald-500/20"
          delay={0.1}
        />
        <StatCard
          title="Total Expenses"
          value={formatCurrency(data.totalExpenses)}
          subtitle="This month"
          icon={<TrendingDown className="w-14 h-14 text-red-500" />}
          className="bg-gradient-to-br from-red-500/5 to-red-500/10 border-red-500/20"
          delay={0.2}
        />
        <StatCard
          title="Cash & Bank"
          value={formatCurrency(data.cashInHand + data.bankBalance)}
          subtitle="Total balance"
          icon={<IndianRupee className="w-14 h-14 text-blue-500" />}
          className="bg-gradient-to-br from-blue-500/5 to-blue-500/10 border-blue-500/20"
          delay={0.3}
        />
      </div>
    ),

    chart: (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="bg-card p-6 rounded-2xl shadow-sm border border-border/50"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h3 className="text-lg font-display font-semibold">Revenue vs Expenses</h3>
          <div className="flex items-center gap-1 bg-muted/60 rounded-lg p-1">
            {(Object.keys(PERIOD_LABELS) as Period[]).map(p => (
              <button
                key={p}
                onClick={() => setChartPeriod(p)}
                className={cn(
                  "px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-200",
                  chartPeriod === p
                    ? "bg-background shadow-sm text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {PERIOD_LABELS[p]}
              </button>
            ))}
          </div>
        </div>
        <div className="h-[320px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
                dy={10}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
                tickFormatter={(val) => `₹${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'hsl(var(--muted)/0.4)', radius: 4 }} />
              <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px', fontSize: 12 }} />
              <Bar dataKey="Sales" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={true} animationDuration={800} />
              <Bar dataKey="Expenses" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={true} animationDuration={800} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>
    ),

    quickstats: (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="bg-card p-6 rounded-2xl shadow-sm border border-border/50"
      >
        <h3 className="text-lg font-display font-semibold mb-4">Quick Stats</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 rounded-xl bg-secondary/50 hover:bg-secondary/80 transition-colors">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg text-primary"><Users className="w-4 h-4" /></div>
              <span className="font-medium text-sm">Total Contacts</span>
            </div>
            <span className="font-bold text-lg">{data.totalContacts}</span>
          </div>
          <div className="flex items-center justify-between p-3 rounded-xl bg-secondary/50 hover:bg-secondary/80 transition-colors">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-500/10 rounded-lg text-purple-500"><Package className="w-4 h-4" /></div>
              <span className="font-medium text-sm">Products</span>
            </div>
            <span className="font-bold text-lg">{data.totalProducts}</span>
          </div>
          <div className="flex items-center justify-between p-3 rounded-xl bg-secondary/50 hover:bg-secondary/80 transition-colors">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-500/10 rounded-lg text-orange-500"><ShoppingCart className="w-4 h-4" /></div>
              <span className="font-medium text-sm">Recent Sales</span>
            </div>
            <span className="font-bold text-lg">{data.recentSales.length}</span>
          </div>
          {data.lowStockCount > 0 && (
            <div className="flex items-center justify-between p-3 rounded-xl bg-red-500/10 border border-red-500/20 hover:bg-red-500/15 transition-colors">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-red-500/20 rounded-lg text-red-600"><AlertCircle className="w-4 h-4" /></div>
                <span className="font-medium text-sm text-red-700 dark:text-red-400">Low Stock Items</span>
              </div>
              <span className="font-bold text-lg text-red-700 dark:text-red-400">{data.lowStockCount}</span>
            </div>
          )}
        </div>
      </motion.div>
    ),

    dues: (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
        className="bg-card p-6 rounded-2xl shadow-sm border border-border/50"
      >
        <h3 className="text-lg font-display font-semibold mb-4">Pending Dues</h3>
        <div className="space-y-5">
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-muted-foreground font-medium">To Receive (Invoices)</span>
              <span className="font-semibold text-emerald-600">{formatCurrency(data.invoiceDue)}</span>
            </div>
            <div className="w-full bg-secondary rounded-full h-2.5 overflow-hidden">
              <motion.div
                className="bg-emerald-500 h-2.5 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: "70%" }}
                transition={{ duration: 1, delay: 0.5, ease: "easeOut" }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-muted-foreground font-medium">To Pay (Purchases)</span>
              <span className="font-semibold text-red-600">{formatCurrency(data.purchaseDue)}</span>
            </div>
            <div className="w-full bg-secondary rounded-full h-2.5 overflow-hidden">
              <motion.div
                className="bg-red-500 h-2.5 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: "40%" }}
                transition={{ duration: 1, delay: 0.6, ease: "easeOut" }}
              />
            </div>
          </div>
        </div>
      </motion.div>
    ),

    recentSales: (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.5 }}
        className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden"
      >
        <div className="px-6 py-5 border-b border-border flex justify-between items-center">
          <h3 className="text-lg font-display font-semibold">Recent Sales</h3>
          <Link href="/sales">
            <Button variant="ghost" size="sm" className="text-primary hover:text-primary hover:bg-primary/10 gap-1">
              View All <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-secondary/50">
              <tr>
                <th className="px-6 py-4 font-semibold">Invoice No</th>
                <th className="px-6 py-4 font-semibold">Date</th>
                <th className="px-6 py-4 font-semibold">Customer</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {data.recentSales.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">No recent sales found.</td>
                </tr>
              )}
              {data.recentSales.map((sale, i) => (
                <motion.tr
                  key={sale.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: 0.5 + i * 0.05 }}
                  className="border-b border-border hover:bg-muted/50 transition-colors"
                >
                  <td className="px-6 py-4 font-medium">{sale.invoiceNumber}</td>
                  <td className="px-6 py-4 text-muted-foreground">{new Date(sale.invoiceDate).toLocaleDateString()}</td>
                  <td className="px-6 py-4">{sale.contactName || 'Cash Sale'}</td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-2.5 py-1 rounded-full text-xs font-medium capitalize",
                      sale.status === 'paid' ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400" :
                      sale.status === 'draft' ? "bg-slate-100 text-slate-700 dark:bg-slate-500/20 dark:text-slate-400" :
                      sale.status === 'overdue' ? "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400" :
                      "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400"
                    )}>
                      {sale.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right font-semibold">{formatCurrency(sale.totalAmount)}</td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    ),
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <PageHeader
          title="Business Overview"
          description="Here's what's happening with your company today."
          className="mb-0"
        />
        <Button
          variant={editMode ? "default" : "outline"}
          size="sm"
          onClick={() => setEditMode(e => !e)}
          className="shrink-0"
        >
          <LayoutDashboard className="w-4 h-4 mr-1.5" />
          {editMode ? "Done" : "Customize"}
        </Button>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={widgetOrder} strategy={verticalListSortingStrategy}>
          <AnimatePresence>
            {widgetOrder.map(id => (
              <SortableWidget key={id} id={id} editMode={editMode}>
                {widgets[id]}
              </SortableWidget>
            ))}
          </AnimatePresence>
        </SortableContext>
      </DndContext>
    </div>
  );
}
