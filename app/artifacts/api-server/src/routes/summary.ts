import { Router, type IRouter } from "express";
import { eq, and, gte, lte, desc, sql } from "drizzle-orm";
import { db, transactionsTable, accountsTable, categoriesTable, budgetsTable } from "@workspace/db";
import {
  GetOverviewQueryParams,
  GetSpendingByCategoryQueryParams,
  GetRecentTransactionsQueryParams,
  GetBudgetStatusQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

function monthRange(month: string): { start: string; end: string } {
  const [year, mon] = month.split("-").map(Number);
  const start = `${month}-01`;
  const lastDay = new Date(year, mon, 0).getDate();
  const end = `${month}-${String(lastDay).padStart(2, "0")}`;
  return { start, end };
}

router.get("/summary/overview", async (req, res): Promise<void> => {
  const queryParams = GetOverviewQueryParams.safeParse(req.query);
  if (!queryParams.success) {
    res.status(400).json({ error: queryParams.error.message });
    return;
  }

  const month = queryParams.data.month ?? currentMonth();
  const { start, end } = monthRange(month);

  const [balanceResult] = await db
    .select({ total: sql<number>`coalesce(sum(${accountsTable.balance}), 0)` })
    .from(accountsTable);

  const txRows = await db
    .select({
      type: transactionsTable.type,
      total: sql<number>`coalesce(sum(${transactionsTable.amount}), 0)`,
    })
    .from(transactionsTable)
    .where(
      and(
        gte(transactionsTable.date, start),
        lte(transactionsTable.date, end)
      )
    )
    .groupBy(transactionsTable.type);

  const monthlyIncome = txRows.find((r) => r.type === "income")?.total ?? 0;
  const monthlyExpenses = txRows.find((r) => r.type === "expense")?.total ?? 0;

  res.json({
    totalBalance: balanceResult?.total ?? 0,
    monthlyIncome,
    monthlyExpenses,
    netSavings: monthlyIncome - monthlyExpenses,
    month,
  });
});

router.get("/summary/spending-by-category", async (req, res): Promise<void> => {
  const queryParams = GetSpendingByCategoryQueryParams.safeParse(req.query);
  if (!queryParams.success) {
    res.status(400).json({ error: queryParams.error.message });
    return;
  }

  const month = queryParams.data.month ?? currentMonth();
  const { start, end } = monthRange(month);

  const rows = await db
    .select({
      categoryId: categoriesTable.id,
      categoryName: categoriesTable.name,
      categoryColor: categoriesTable.color,
      categoryIcon: categoriesTable.icon,
      total: sql<number>`coalesce(sum(${transactionsTable.amount}), 0)`,
    })
    .from(transactionsTable)
    .innerJoin(categoriesTable, eq(transactionsTable.categoryId, categoriesTable.id))
    .where(
      and(
        eq(transactionsTable.type, "expense"),
        gte(transactionsTable.date, start),
        lte(transactionsTable.date, end)
      )
    )
    .groupBy(categoriesTable.id, categoriesTable.name, categoriesTable.color, categoriesTable.icon)
    .orderBy(sql`sum(${transactionsTable.amount}) DESC`);

  res.json(rows);
});

router.get("/summary/monthly-trend", async (req, res): Promise<void> => {
  const rows = await db
    .select({
      month: sql<string>`to_char(${transactionsTable.date}::date, 'YYYY-MM')`,
      type: transactionsTable.type,
      total: sql<number>`coalesce(sum(${transactionsTable.amount}), 0)`,
    })
    .from(transactionsTable)
    .where(
      gte(
        sql`${transactionsTable.date}::date`,
        sql`(current_date - interval '5 months')::date`
      )
    )
    .groupBy(
      sql`to_char(${transactionsTable.date}::date, 'YYYY-MM')`,
      transactionsTable.type
    )
    .orderBy(sql`to_char(${transactionsTable.date}::date, 'YYYY-MM')`);

  // Pivot into per-month objects
  const monthMap: Record<string, { month: string; income: number; expenses: number }> = {};
  for (const row of rows) {
    if (!monthMap[row.month]) {
      monthMap[row.month] = { month: row.month, income: 0, expenses: 0 };
    }
    if (row.type === "income") monthMap[row.month].income = Number(row.total);
    if (row.type === "expense") monthMap[row.month].expenses = Number(row.total);
  }

  res.json(Object.values(monthMap).sort((a, b) => a.month.localeCompare(b.month)));
});

router.get("/summary/recent-transactions", async (req, res): Promise<void> => {
  const queryParams = GetRecentTransactionsQueryParams.safeParse(req.query);
  if (!queryParams.success) {
    res.status(400).json({ error: queryParams.error.message });
    return;
  }

  const limit = queryParams.data.limit ?? 10;

  const rows = await db
    .select({
      id: transactionsTable.id,
      accountId: transactionsTable.accountId,
      categoryId: transactionsTable.categoryId,
      type: transactionsTable.type,
      amount: transactionsTable.amount,
      description: transactionsTable.description,
      date: transactionsTable.date,
      notes: transactionsTable.notes,
      createdAt: transactionsTable.createdAt,
      accountName: accountsTable.name,
      categoryName: categoriesTable.name,
      categoryColor: categoriesTable.color,
      categoryIcon: categoriesTable.icon,
    })
    .from(transactionsTable)
    .leftJoin(accountsTable, eq(transactionsTable.accountId, accountsTable.id))
    .leftJoin(categoriesTable, eq(transactionsTable.categoryId, categoriesTable.id))
    .orderBy(desc(transactionsTable.date), desc(transactionsTable.createdAt))
    .limit(limit);

  res.json(rows);
});

router.get("/summary/budget-status", async (req, res): Promise<void> => {
  const queryParams = GetBudgetStatusQueryParams.safeParse(req.query);
  if (!queryParams.success) {
    res.status(400).json({ error: queryParams.error.message });
    return;
  }

  const month = queryParams.data.month ?? currentMonth();
  const { start, end } = monthRange(month);

  const budgets = await db
    .select({
      budgetId: budgetsTable.id,
      categoryId: budgetsTable.categoryId,
      categoryName: categoriesTable.name,
      categoryColor: categoriesTable.color,
      categoryIcon: categoriesTable.icon,
      budgetAmount: budgetsTable.amount,
    })
    .from(budgetsTable)
    .leftJoin(categoriesTable, eq(budgetsTable.categoryId, categoriesTable.id))
    .where(eq(budgetsTable.month, month));

  if (budgets.length === 0) {
    res.json([]);
    return;
  }

  const spendingRows = await db
    .select({
      categoryId: transactionsTable.categoryId,
      spent: sql<number>`coalesce(sum(${transactionsTable.amount}), 0)`,
    })
    .from(transactionsTable)
    .where(
      and(
        eq(transactionsTable.type, "expense"),
        gte(transactionsTable.date, start),
        lte(transactionsTable.date, end)
      )
    )
    .groupBy(transactionsTable.categoryId);

  const spentMap: Record<number, number> = {};
  for (const row of spendingRows) {
    if (row.categoryId != null) spentMap[row.categoryId] = Number(row.spent);
  }

  const result = budgets.map((b) => {
    const spentAmount = spentMap[b.categoryId] ?? 0;
    const remainingAmount = b.budgetAmount - spentAmount;
    const percentUsed = b.budgetAmount > 0 ? (spentAmount / b.budgetAmount) * 100 : 0;
    return {
      budgetId: b.budgetId,
      categoryId: b.categoryId,
      categoryName: b.categoryName ?? "Uncategorized",
      categoryColor: b.categoryColor ?? "#6366f1",
      categoryIcon: b.categoryIcon ?? "tag",
      budgetAmount: b.budgetAmount,
      spentAmount,
      remainingAmount,
      percentUsed,
    };
  });

  res.json(result);
});

export default router;
