import type { Express } from "express";
import { createServer, type Server } from "node:http";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

export async function registerRoutes(app: Express): Promise<Server> {
  app.post("/api/spending-insights", async (req, res) => {
    try {
      const { expenses, monthlyBudget, currency } = req.body;

      if (!expenses || !Array.isArray(expenses)) {
        return res.status(400).json({ error: "Expenses array is required" });
      }

      const totalSpent = expenses.reduce((sum: number, e: any) => sum + (e.amount || 0), 0);
      const budget = monthlyBudget && monthlyBudget > 0 ? monthlyBudget : 1000;
      const currencySymbol = currency || "$";
      const categoryTotals: Record<string, number> = {};
      expenses.forEach((e: any) => {
        categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
      });

      const categoryBreakdown = Object.entries(categoryTotals)
        .map(([cat, amount]) => `${cat}: ${currencySymbol}${amount.toFixed(2)}`)
        .join(", ");

      const budgetUsedPercent = Math.min(((totalSpent / budget) * 100), 999).toFixed(1);
      
      const prompt = `You are a helpful financial advisor. Based on the following spending data, provide 3-5 practical, actionable tips to help manage spending better.

Monthly Budget: ${currencySymbol}${budget}
Total Spent This Month: ${currencySymbol}${totalSpent.toFixed(2)}
Budget Used: ${budgetUsedPercent}%
Spending by Category: ${categoryBreakdown || "No expenses yet"}
Number of Transactions: ${expenses.length}

Provide personalized advice based on this data. Keep each tip concise (1-2 sentences). Focus on practical actions the user can take. If they're under budget, acknowledge that positively. If over budget, be encouraging but realistic.

Format your response as a JSON object with this structure:
{
  "summary": "Brief 1-sentence summary of their financial health",
  "tips": ["tip1", "tip2", "tip3"],
  "status": "on_track" | "caution" | "over_budget"
}`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
        max_tokens: 500,
      });

      const content = response.choices[0]?.message?.content || "{}";
      const insights = JSON.parse(content);

      res.json(insights);
    } catch (error) {
      console.error("Error generating spending insights:", error);
      res.status(500).json({ error: "Failed to generate insights" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
