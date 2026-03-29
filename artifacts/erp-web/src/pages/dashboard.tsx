import { useApp } from "@/context/AppContext";
import { useGetDashboard } from "@workspace/api-client-react";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { formatCurrency, cn } from "@/lib/utils";
import { IndianRupee, TrendingUp, TrendingDown, Users, Package, AlertCircle, ShoppingCart } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

export default function Dashboard() {
  const { activeCompanyId } = useApp();
  
  const { data, isLoading } = useGetDashboard(activeCompanyId as number, { period: 'month' }, {
    query: { enabled: !!activeCompanyId }
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-64 rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-36 rounded-2xl" />)}
        </div>
        <Skeleton className="h-[400px] w-full rounded-2xl" />
      </div>
    );
  }

  if (!data) return null;

  // Transform data for chart
  const chartData = data.monthlySales.map((sale, i) => {
    const expense = data.monthlyExpenses.find(e => e.month === sale.month);
    return {
      name: sale.month,
      Sales: sale.amount,
      Expenses: expense ? expense.amount : 0
    };
  });

  return (
    <div className="space-y-8 pb-10">
      <PageHeader 
        title="Business Overview" 
        description="Here's what's happening with your company today."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Net Profit"
          value={formatCurrency(data.netProfit)}
          subtitle="This month"
          icon={<IndianRupee className="w-12 h-12 text-primary" />}
          className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20"
        />
        <StatCard
          title="Total Sales"
          value={formatCurrency(data.totalSales)}
          subtitle="This month"
          icon={<TrendingUp className="w-12 h-12 text-green-500" />}
        />
        <StatCard
          title="Total Expenses"
          value={formatCurrency(data.totalExpenses)}
          subtitle="This month"
          icon={<TrendingDown className="w-12 h-12 text-red-500" />}
        />
        <StatCard
          title="Cash & Bank"
          value={formatCurrency(data.cashInHand + data.bankBalance)}
          subtitle="Total balance"
          icon={<IndianRupee className="w-12 h-12 text-blue-500" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-card p-6 rounded-2xl shadow-sm border border-border/50">
          <h3 className="text-lg font-display font-semibold mb-6">Revenue vs Expenses</h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} tickFormatter={(val) => `₹${val/1000}k`} />
                <Tooltip 
                  cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
                  contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                <Bar dataKey="Sales" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={40} />
                <Bar dataKey="Expenses" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-card p-6 rounded-2xl shadow-sm border border-border/50">
            <h3 className="text-lg font-display font-semibold mb-4">Quick Stats</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-xl bg-secondary/50">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg text-primary"><Users className="w-4 h-4"/></div>
                  <span className="font-medium">Total Contacts</span>
                </div>
                <span className="font-bold">{data.totalContacts}</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-secondary/50">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-500/10 rounded-lg text-purple-500"><Package className="w-4 h-4"/></div>
                  <span className="font-medium">Products</span>
                </div>
                <span className="font-bold">{data.totalProducts}</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-red-500/20 rounded-lg text-red-600"><AlertCircle className="w-4 h-4"/></div>
                  <span className="font-medium text-red-700">Low Stock Items</span>
                </div>
                <span className="font-bold text-red-700">{data.lowStockCount}</span>
              </div>
            </div>
          </div>

          <div className="bg-card p-6 rounded-2xl shadow-sm border border-border/50">
            <h3 className="text-lg font-display font-semibold mb-4">Pending Dues</h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted-foreground">To Receive (Invoices)</span>
                  <span className="font-medium text-green-600">{formatCurrency(data.invoiceDue)}</span>
                </div>
                <div className="w-full bg-secondary rounded-full h-2">
                  <div className="bg-green-500 h-2 rounded-full" style={{ width: '70%' }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted-foreground">To Pay (Purchases)</span>
                  <span className="font-medium text-red-600">{formatCurrency(data.purchaseDue)}</span>
                </div>
                <div className="w-full bg-secondary rounded-full h-2">
                  <div className="bg-red-500 h-2 rounded-full" style={{ width: '40%' }}></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        <div className="px-6 py-5 border-b border-border flex justify-between items-center">
          <h3 className="text-lg font-display font-semibold">Recent Sales</h3>
          <Button variant="ghost" size="sm" className="text-primary hover:text-primary hover:bg-primary/10">View All</Button>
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
              {data.recentSales.map((sale) => (
                <tr key={sale.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                  <td className="px-6 py-4 font-medium">{sale.invoiceNumber}</td>
                  <td className="px-6 py-4 text-muted-foreground">{new Date(sale.invoiceDate).toLocaleDateString()}</td>
                  <td className="px-6 py-4">{sale.contactName || 'Cash Sale'}</td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-2.5 py-1 rounded-full text-xs font-medium capitalize",
                      sale.status === 'paid' ? "bg-green-100 text-green-700" :
                      sale.status === 'draft' ? "bg-slate-100 text-slate-700" :
                      sale.status === 'overdue' ? "bg-red-100 text-red-700" :
                      "bg-blue-100 text-blue-700"
                    )}>
                      {sale.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right font-semibold">{formatCurrency(sale.totalAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
