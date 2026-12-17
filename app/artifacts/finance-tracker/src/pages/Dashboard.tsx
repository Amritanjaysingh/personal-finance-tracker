import { useGetOverview, useGetMonthlyTrend, useGetRecentTransactions, useGetBudgetStatus, useGetSpendingByCategory } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/format";
import { ArrowDownRight, ArrowUpRight, TrendingUp, Wallet, PiggyBank } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export default function Dashboard() {
  const currentMonth = format(new Date(), "yyyy-MM");
  
  const { data: overview, isLoading: loadingOverview } = useGetOverview({ month: currentMonth });
  const { data: trend, isLoading: loadingTrend } = useGetMonthlyTrend();
  const { data: recentTxs, isLoading: loadingTxs } = useGetRecentTransactions({ limit: 5 });
  const { data: budgets, isLoading: loadingBudgets } = useGetBudgetStatus({ month: currentMonth });
  const { data: spending, isLoading: loadingSpending } = useGetSpendingByCategory({ month: currentMonth });

  const chartData = trend?.map(t => ({
    month: format(new Date(t.month + "-01"), "MMM"),
    Income: t.income,
    Expenses: t.expenses
  })) || [];

  const pieData = spending?.filter(s => s.total > 0).map(s => ({
    name: s.categoryName,
    value: s.total,
    color: s.categoryColor || "hsl(var(--primary))"
  })) || [];

  return (
    <div className="p-8 space-y-8">
      <div className="flex flex-col gap-2">
        <h1 className="font-serif text-4xl tracking-tight text-foreground">Overview</h1>
        <p className="text-muted-foreground">Here's a look at your financial health for {format(new Date(), "MMMM yyyy")}.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-sans font-medium text-muted-foreground">Total Balance</CardTitle>
            <Wallet className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            {loadingOverview ? <Skeleton className="h-8 w-32" /> : (
              <div className="text-3xl font-serif font-bold text-foreground">
                {formatCurrency(overview?.totalBalance || 0)}
              </div>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-sans font-medium text-muted-foreground">Monthly Income</CardTitle>
            <ArrowUpRight className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            {loadingOverview ? <Skeleton className="h-8 w-32" /> : (
              <div className="text-3xl font-serif font-bold text-foreground">
                {formatCurrency(overview?.monthlyIncome || 0)}
              </div>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-sans font-medium text-muted-foreground">Monthly Expenses</CardTitle>
            <ArrowDownRight className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            {loadingOverview ? <Skeleton className="h-8 w-32" /> : (
              <div className="text-3xl font-serif font-bold text-foreground">
                {formatCurrency(overview?.monthlyExpenses || 0)}
              </div>
            )}
          </CardContent>
        </Card>
        
        <Card className="bg-primary text-primary-foreground border-transparent">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-sans font-medium text-primary-foreground/80">Net Savings</CardTitle>
            <PiggyBank className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            {loadingOverview ? <Skeleton className="h-8 w-32 bg-primary-foreground/20" /> : (
              <div className="text-3xl font-serif font-bold text-accent">
                {formatCurrency(overview?.netSavings || 0)}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Cash Flow Trend</CardTitle>
            <CardDescription>Income and expenses over the last 6 months</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingTrend ? (
              <div className="h-[300px] flex items-center justify-center"><Skeleton className="h-full w-full" /></div>
            ) : (
              <div className="h-[300px] w-full mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--destructive))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value/1000}k`} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
                      itemStyle={{ color: 'hsl(var(--foreground))' }}
                    />
                    <Area type="monotone" dataKey="Income" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorIncome)" strokeWidth={2} />
                    <Area type="monotone" dataKey="Expenses" stroke="hsl(var(--destructive))" fillOpacity={1} fill="url(#colorExpense)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Spending by Category</CardTitle>
            <CardDescription>Where your money went this month</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center">
            {loadingSpending ? (
               <Skeleton className="h-[250px] w-[250px] rounded-full" />
            ) : pieData.length === 0 ? (
               <div className="h-[250px] flex items-center justify-center text-muted-foreground">No expenses this month.</div>
            ) : (
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={2}
                      dataKey="value"
                      stroke="none"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value: number) => formatCurrency(value)}
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '8px', border: 'none' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
            <div className="w-full mt-4 space-y-3 max-h-[120px] overflow-y-auto pr-2">
              {pieData.map((category) => (
                <div key={category.name} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: category.color }} />
                    <span className="font-medium text-foreground">{category.name}</span>
                  </div>
                  <span className="text-muted-foreground">{formatCurrency(category.value)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Budget Status</CardTitle>
            <CardDescription>Watch your spending limits</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {loadingBudgets ? (
              Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)
            ) : budgets?.length === 0 ? (
               <div className="text-muted-foreground py-4 text-center">No budgets set for this month.</div>
            ) : (
              budgets?.slice(0, 4).map((budget) => (
                <div key={budget.budgetId} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{budget.categoryName}</span>
                    </div>
                    <span className="text-muted-foreground">
                      <span className={budget.percentUsed >= 100 ? "text-destructive font-semibold" : "text-foreground"}>
                        {formatCurrency(budget.spentAmount)}
                      </span>
                      {" / "}{formatCurrency(budget.budgetAmount)}
                    </span>
                  </div>
                  <Progress 
                    value={Math.min(budget.percentUsed, 100)} 
                    className="h-2"
                    indicatorClassName={budget.percentUsed >= 100 ? "bg-destructive" : budget.percentUsed >= 80 ? "bg-accent" : "bg-primary"}
                  />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Transactions</CardTitle>
            <CardDescription>Your latest financial activities</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingTxs ? (
              <div className="space-y-4">
                {Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : recentTxs?.length === 0 ? (
               <div className="text-muted-foreground py-4 text-center">No recent transactions.</div>
            ) : (
              <div className="space-y-4">
                {recentTxs?.map((tx, i) => (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    key={tx.id} 
                    className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div 
                        className="w-10 h-10 rounded-full flex items-center justify-center text-white"
                        style={{ backgroundColor: tx.categoryColor || "hsl(var(--muted))" }}
                      >
                        <span className="text-lg">{tx.categoryIcon || "🏷️"}</span>
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{tx.description}</p>
                        <p className="text-xs text-muted-foreground">{tx.accountName} • {formatDate(tx.date)}</p>
                      </div>
                    </div>
                    <div className={cn(
                      "font-semibold text-right",
                      tx.type === "income" ? "text-emerald-600" : "text-foreground"
                    )}>
                      {tx.type === "income" ? "+" : "-"}{formatCurrency(tx.amount)}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
