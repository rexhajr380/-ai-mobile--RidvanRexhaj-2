import type { Express } from "express";
import { createServer, type Server } from "node:http";
import OpenAI from "openai";
import { createClient } from "@supabase/supabase-js";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

const supabaseAdmin = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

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

  app.post("/api/upload-avatar", async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const token = authHeader.split(" ")[1];
      const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);

      if (authError || !user) {
        return res.status(401).json({ error: "Invalid or expired token" });
      }

      const { imageData, fileName } = req.body;

      if (!imageData || !fileName) {
        return res.status(400).json({ error: "Missing required fields: imageData, fileName" });
      }

      const userId = user.id;
      const buffer = Buffer.from(imageData, "base64");

      const { data: existingFiles } = await supabaseAdmin.storage
        .from("profile-images")
        .list(userId);

      if (existingFiles && existingFiles.length > 0) {
        const filesToDelete = existingFiles.map((f) => `${userId}/${f.name}`);
        await supabaseAdmin.storage.from("profile-images").remove(filesToDelete);
      }

      const filePath = `${userId}/${fileName}`;
      const { error: uploadError } = await supabaseAdmin.storage
        .from("profile-images")
        .upload(filePath, buffer, {
          contentType: "image/jpeg",
          cacheControl: "3600",
          upsert: true,
        });

      if (uploadError) {
        console.error("Storage upload error:", uploadError);
        return res.status(500).json({ error: uploadError.message });
      }

      const { data: urlData } = supabaseAdmin.storage
        .from("profile-images")
        .getPublicUrl(filePath);

      const { error: profileError } = await supabaseAdmin
        .from("profiles")
        .upsert(
          {
            id: userId,
            avatar_path: filePath,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "id" }
        );

      if (profileError) {
        console.error("Profile update error:", profileError);
        return res.status(500).json({ error: profileError.message });
      }

      res.json({ 
        success: true, 
        url: urlData?.publicUrl,
        path: filePath
      });
    } catch (error: any) {
      console.error("Avatar upload error:", error);
      res.status(500).json({ error: error.message || "Failed to upload avatar" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
