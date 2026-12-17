import { 
  useListAccounts, 
  useCreateAccount, 
  useUpdateAccount, 
  useDeleteAccount, 
  getListAccountsQueryKey,
  getGetOverviewQueryKey,
  getListTransactionsQueryKey,
  getGetRecentTransactionsQueryKey,
  getGetBudgetStatusQueryKey,
  getGetSpendingByCategoryQueryKey,
  getGetMonthlyTrendQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Plus, Building2, CreditCard, Landmark, Wallet, Trash2, Edit2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

const accountSchema = z.object({
  name: z.string().min(1, "Name is required"),
  type: z.enum(["checking", "savings", "credit", "cash", "investment"]),
  balance: z.coerce.number(),
  currency: z.string().min(1).default("USD"),
  color: z.string().optional()
});

type AccountFormValues = z.infer<typeof accountSchema>;

export default function Accounts() {
  const queryClient = useQueryClient();
  const { data: accounts, isLoading } = useListAccounts();
  const deleteMutation = useDeleteAccount();
  const createMutation = useCreateAccount();
  const updateMutation = useUpdateAccount();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const form = useForm<AccountFormValues>({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      name: "",
      type: "checking",
      balance: 0,
      currency: "USD",
      color: "#10b981"
    }
  });

  const handleOpenCreate = () => {
    setEditingId(null);
    form.reset({ name: "", type: "checking", balance: 0, currency: "USD", color: "#10b981" });
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (acc: any) => {
    setEditingId(acc.id);
    form.reset({
      name: acc.name,
      type: acc.type,
      balance: acc.balance,
      currency: acc.currency,
      color: acc.color || "#10b981"
    });
    setIsDialogOpen(true);
  };

  const onSubmit = (data: AccountFormValues) => {
    if (editingId) {
      updateMutation.mutate({ id: editingId, data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAccountsQueryKey() });
          setIsDialogOpen(false);
        }
      });
    } else {
      createMutation.mutate({ data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAccountsQueryKey() });
          setIsDialogOpen(false);
        }
      });
    }
  };

  const getAccountIcon = (type: string) => {
    switch (type) {
      case "checking": return <Landmark className="h-6 w-6" />;
      case "savings": return <PiggyBankIcon className="h-6 w-6" />;
      case "credit": return <CreditCard className="h-6 w-6" />;
      case "investment": return <Building2 className="h-6 w-6" />;
      default: return <Wallet className="h-6 w-6" />;
    }
  };

  const PiggyBankIcon = ({className}: {className?: string}) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinelinejoin="round" className={className}><path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.5-1 2-1.5 2-2 2-4 2-6 0-1.5-1-3-3-3z"/><path d="M2 9v1c0 1.1.9 2 2 2h1"/><path d="M16 11h.01"/></svg>
  );

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this account? It will cascade delete all transactions associated with it.")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAccountsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getListTransactionsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetOverviewQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetMonthlyTrendQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetRecentTransactionsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetBudgetStatusQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetSpendingByCategoryQueryKey() });
        }
      });
    }
  };

  const totalNetWorth = accounts?.reduce((sum, acc) => sum + (acc.type === 'credit' ? -acc.balance : acc.balance), 0) || 0;

  return (
    <div className="p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl tracking-tight text-foreground">Accounts</h1>
          <p className="text-muted-foreground mt-2">Manage your bank accounts, credit cards, and investments.</p>
        </div>
        <Button onClick={handleOpenCreate} className="shrink-0 gap-2">
          <Plus className="h-4 w-4" />
          Add Account
        </Button>
      </div>

      <Card className="bg-sidebar text-sidebar-foreground border-transparent">
        <CardContent className="p-8 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-sidebar-foreground/70 mb-1">Total Net Worth</p>
            <div className="text-4xl font-serif font-bold text-accent">
              {isLoading ? <Skeleton className="h-10 w-48 bg-sidebar-primary" /> : formatCurrency(totalNetWorth)}
            </div>
          </div>
          <Building2 className="h-16 w-16 text-sidebar-primary/50" />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          Array(4).fill(0).map((_, i) => (
            <Card key={i} className="overflow-hidden">
              <CardContent className="p-6">
                <Skeleton className="h-12 w-12 rounded-full mb-4" />
                <Skeleton className="h-6 w-32 mb-2" />
                <Skeleton className="h-8 w-40" />
              </CardContent>
            </Card>
          ))
        ) : (
          accounts?.map((acc, i) => (
            <motion.div
              key={acc.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card className="h-full relative overflow-hidden group hover:border-primary/50 transition-colors">
                <div 
                  className="absolute top-0 left-0 w-1 h-full"
                  style={{ backgroundColor: acc.color || 'hsl(var(--primary))' }}
                />
                <CardContent className="p-6 flex flex-col h-full">
                  <div className="flex justify-between items-start mb-6">
                    <div className="p-3 rounded-xl bg-muted/50 text-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                      {getAccountIcon(acc.type)}
                    </div>
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOpenEdit(acc)}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-destructive hover:bg-destructive/10"
                        onClick={() => handleDelete(acc.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  
                  <div className="space-y-1 mt-auto">
                    <h3 className="font-semibold text-foreground text-lg">{acc.name}</h3>
                    <p className="text-sm text-muted-foreground capitalize">{acc.type}</p>
                    <div className="pt-4">
                      <p className="text-2xl font-serif font-bold text-foreground">
                        {acc.type === 'credit' && acc.balance > 0 ? '-' : ''}{formatCurrency(acc.balance, acc.currency)}
                      </p>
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
            <DialogTitle>{editingId ? "Edit Account" : "Add Account"}</DialogTitle>
            <DialogDescription>
              {editingId ? "Update your account details." : "Create a new financial account to track."}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Account Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Chase Checking" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Account Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="checking">Checking</SelectItem>
                        <SelectItem value="savings">Savings</SelectItem>
                        <SelectItem value="credit">Credit Card</SelectItem>
                        <SelectItem value="investment">Investment</SelectItem>
                        <SelectItem value="cash">Cash</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="balance"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Current Balance</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="color"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Theme Color</FormLabel>
                      <FormControl>
                        <div className="flex gap-2 items-center">
                          <Input type="color" className="w-12 h-9 p-1 px-1" {...field} />
                          <Input className="flex-1" {...field} placeholder="#HexColor" />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <DialogFooter className="mt-6">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingId ? "Save Changes" : "Create Account"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
