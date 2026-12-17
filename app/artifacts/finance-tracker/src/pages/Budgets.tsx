import { 
  useListBudgets, 
  useCreateBudget, 
  useUpdateBudget, 
  useDeleteBudget, 
  useListCategories,
  getListBudgetsQueryKey, 
  useGetBudgetStatus,
  getGetBudgetStatusQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Plus, PiggyBank, Edit2, Trash2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

const budgetSchema = z.object({
  categoryId: z.coerce.number().min(1, "Category is required"),
  amount: z.coerce.number().min(0.01, "Amount must be greater than 0")
});

type BudgetFormValues = z.infer<typeof budgetSchema>;

export default function Budgets() {
  const currentMonth = format(new Date(), "yyyy-MM");
  const queryClient = useQueryClient();
  
  const { data: budgetsStatus, isLoading } = useGetBudgetStatus({ month: currentMonth });
  const { data: rawBudgets } = useListBudgets({ month: currentMonth });
  const { data: categories } = useListCategories();
  
  const deleteMutation = useDeleteBudget();
  const createMutation = useCreateBudget();
  const updateMutation = useUpdateBudget();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const form = useForm<BudgetFormValues>({
    resolver: zodResolver(budgetSchema),
    defaultValues: {
      amount: 0
    }
  });

  const handleOpenCreate = () => {
    setEditingId(null);
    form.reset({ amount: 0, categoryId: undefined as any });
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (budgetStat: any) => {
    setEditingId(budgetStat.budgetId);
    form.reset({
      categoryId: budgetStat.categoryId,
      amount: budgetStat.budgetAmount
    });
    setIsDialogOpen(true);
  };

  const onSubmit = (data: BudgetFormValues) => {
    if (editingId) {
      updateMutation.mutate({ id: editingId, data: { amount: data.amount } }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetBudgetStatusQueryKey() });
          queryClient.invalidateQueries({ queryKey: getListBudgetsQueryKey() });
          setIsDialogOpen(false);
        }
      });
    } else {
      createMutation.mutate({ data: { ...data, month: currentMonth } }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetBudgetStatusQueryKey() });
          queryClient.invalidateQueries({ queryKey: getListBudgetsQueryKey() });
          setIsDialogOpen(false);
        }
      });
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this budget limit?")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetBudgetStatusQueryKey() });
          queryClient.invalidateQueries({ queryKey: getListBudgetsQueryKey() });
        }
      });
    }
  };

  const totalBudget = budgetsStatus?.reduce((sum, b) => sum + b.budgetAmount, 0) || 0;
  const totalSpent = budgetsStatus?.reduce((sum, b) => sum + b.spentAmount, 0) || 0;
  const totalRemaining = totalBudget - totalSpent;
  const globalPercent = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

  // Filter out categories that already have a budget set for this month when creating
  const existingCategoryIds = rawBudgets?.map(b => b.categoryId) || [];
  const availableCategories = editingId 
    ? categories 
    : categories?.filter(c => (c.type === 'expense' || c.type === 'both') && !existingCategoryIds.includes(c.id));

  return (
    <div className="p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl tracking-tight text-foreground">Budgets</h1>
          <p className="text-muted-foreground mt-2">Track spending limits for {format(new Date(), "MMMM yyyy")}.</p>
        </div>
        <Button onClick={handleOpenCreate} className="shrink-0 gap-2">
          <Plus className="h-4 w-4" />
          Create Budget
        </Button>
      </div>

      <Card className="bg-primary text-primary-foreground border-transparent shadow-md">
        <CardContent className="p-8">
          <div className="flex flex-col md:flex-row gap-8 items-center justify-between">
            <div className="flex-1 w-full space-y-4">
              <div>
                <p className="text-primary-foreground/70 font-medium">Total Monthly Budget</p>
                <div className="text-4xl font-serif font-bold mt-1">
                  {isLoading ? <Skeleton className="h-10 w-48 bg-primary-foreground/20" /> : formatCurrency(totalBudget)}
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between text-sm font-medium">
                  <span>Spent: {formatCurrency(totalSpent)}</span>
                  <span>Remaining: {formatCurrency(totalRemaining > 0 ? totalRemaining : 0)}</span>
                </div>
                <Progress 
                  value={Math.min(globalPercent, 100)} 
                  className="h-3 bg-primary-foreground/20" 
                  indicatorClassName={globalPercent >= 100 ? "bg-destructive" : globalPercent >= 80 ? "bg-accent" : "bg-white"}
                />
              </div>
            </div>
            <div className="hidden md:flex p-6 rounded-full bg-primary-foreground/10">
              <PiggyBank className="w-16 h-16 text-accent" />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {isLoading ? (
          Array(4).fill(0).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6 space-y-4">
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-4 w-full" />
                <div className="flex justify-between">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-24" />
                </div>
              </CardContent>
            </Card>
          ))
        ) : budgetsStatus?.length === 0 ? (
          <div className="col-span-full py-12 text-center text-muted-foreground border-2 border-dashed border-border rounded-xl">
            <PiggyBank className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium text-foreground">No budgets set</h3>
            <p className="mb-4">You haven't set up any budgets for this month.</p>
            <Button variant="outline" onClick={handleOpenCreate}>Create your first budget</Button>
          </div>
        ) : (
          budgetsStatus?.map((budget, i) => (
            <motion.div
              key={budget.budgetId}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card className="group">
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-10 h-10 rounded-full flex items-center justify-center text-white text-lg shadow-sm"
                        style={{ backgroundColor: budget.categoryColor || "var(--primary)" }}
                      >
                        {budget.categoryIcon || "🏷️"}
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg">{budget.categoryName}</h3>
                        <p className="text-sm text-muted-foreground">
                          {budget.percentUsed.toFixed(0)}% used
                        </p>
                      </div>
                    </div>
                    <div className="text-right flex items-start gap-4">
                      <div>
                        <div className="font-bold text-foreground">
                          {formatCurrency(budget.budgetAmount)}
                        </div>
                        <div className="text-xs text-muted-foreground font-medium text-right mt-1">
                          Limit
                        </div>
                      </div>
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-1 -mt-1">
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleOpenEdit(budget)}>
                          <Edit2 className="h-3 w-3" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-6 w-6 text-destructive hover:bg-destructive/10"
                          onClick={() => handleDelete(budget.budgetId)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Progress 
                      value={Math.min(budget.percentUsed, 100)} 
                      className="h-2"
                      indicatorClassName={
                        budget.percentUsed >= 100 ? "bg-destructive" 
                        : budget.percentUsed >= 80 ? "bg-accent" 
                        : "bg-primary"
                      }
                    />
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        Spent: <span className="font-medium text-foreground">{formatCurrency(budget.spentAmount)}</span>
                      </span>
                      <span className="text-muted-foreground">
                        Left: <span className={budget.percentUsed >= 100 ? "text-destructive font-semibold" : "font-medium text-foreground"}>
                          {formatCurrency(budget.remainingAmount)}
                        </span>
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Budget" : "Create Budget"}</DialogTitle>
            <DialogDescription>
              {editingId ? "Update your budget limit for this category." : `Set a spending limit for a category in ${format(new Date(), "MMMM")}.`}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="categoryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select 
                      onValueChange={(val) => field.onChange(Number(val))} 
                      value={field.value?.toString()}
                      disabled={!!editingId} // Cannot change category of existing budget
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {availableCategories?.map(cat => (
                          <SelectItem key={cat.id} value={cat.id.toString()}>
                            <span className="flex items-center gap-2">
                              <span>{cat.icon}</span> {cat.name}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Monthly Limit Amount</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter className="mt-6">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingId ? "Save Changes" : "Create Budget"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
