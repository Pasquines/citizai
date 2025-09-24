import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, updateUserPreferencesSchema } from "@shared/schema";
import bcrypt from "bcrypt";
import { z } from "zod";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Authentication routes
  app.post("/api/auth/signup", async (req, res) => {
    try {
      const { email, password, name } = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ error: "User already exists" });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);
      
      // Create user
      const user = await storage.createUser({
        email,
        password: hashedPassword,
        name,
      });

      // Remove password from response
      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Signup error:", error);
      res.status(400).json({ error: "Invalid input" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = loginSchema.parse(req.body);
      
      // Find user
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      // Verify password
      const isValid = await bcrypt.compare(password, user.password);
      if (!isValid) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      // Remove password from response
      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Login error:", error);
      res.status(400).json({ error: "Invalid input" });
    }
  });

  // User preferences routes
  app.get("/api/user/preferences/:userId", async (req, res) => {
    try {
      const { userId } = req.params;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Get preferences error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/user/preferences/:userId", async (req, res) => {
    try {
      const { userId } = req.params;
      const preferences = updateUserPreferencesSchema.parse(req.body);
      
      const updatedUser = await storage.updateUserPreferences(userId, preferences);
      
      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      const { password: _, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Update preferences error:", error);
      res.status(400).json({ error: "Invalid input" });
    }
  });

  app.post("/api/user/:userId/complete-onboarding", async (req, res) => {
    try {
      const { userId } = req.params;
      const updatedUser = await storage.markOnboardingComplete(userId);
      
      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      const { password: _, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Complete onboarding error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/user/:userId/read-later", async (req, res) => {
    try {
      const { userId } = req.params;
      const { articleIds } = z.object({ articleIds: z.array(z.string()) }).parse(req.body);
      
      const updatedUser = await storage.updateUserReadLater(userId, articleIds);
      
      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      const { password: _, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Update read later error:", error);
      res.status(400).json({ error: "Invalid input" });
    }
  });

  // Article routes
  app.get("/api/articles", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 20;
      const articles = await storage.getArticles(limit);
      res.json(articles);
    } catch (error) {
      console.error("Get articles error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/articles/personalized/:userId", async (req, res) => {
    try {
      const { userId } = req.params;
      const limit = parseInt(req.query.limit as string) || 20;
      const articles = await storage.getPersonalizedArticles(userId, limit);
      res.json(articles);
    } catch (error) {
      console.error("Get personalized articles error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // AI-powered impact analysis
  app.post("/api/articles/:articleId/analyze-impact", async (req, res) => {
    try {
      const { articleId } = req.params;
      const { userId } = z.object({ userId: z.string() }).parse(req.body);
      
      // Get user data for personalization
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // For now, get article data from the request body since we don't have real articles yet
      const { articleTitle, articleSummary } = z.object({
        articleTitle: z.string(),
        articleSummary: z.string(),
      }).parse(req.body);

      // Create personalized prompt based on user data
      const userContext = `User Profile:
- Location: ${user.location || 'Not specified'}
- Interests: ${user.interests?.length ? user.interests.join(', ') : 'Not specified'}
- News Sources: ${user.sources?.length ? user.sources.join(', ') : 'Not specified'}`;

      const prompt = `As a civic information assistant, analyze how this news article specifically impacts this user. Provide a personalized, actionable explanation in 2-3 sentences.

${userContext}

Article: "${articleTitle}"
Summary: ${articleSummary}

Focus on:
1. Direct impacts on their location/community
2. Relevance to their stated interests
3. Actionable insights they can use

Response should be conversational, specific, and helpful - not generic civic advice.`;

      // Call Gemini API
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: prompt
            }]
          }]
        })
      });

      if (!response.ok) {
        throw new Error(`Gemini API error: ${response.status}`);
      }

      const data = await response.json();
      const analysis = data.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!analysis) {
        throw new Error('No analysis returned from Gemini API');
      }

      res.json({ 
        analysis: analysis.trim(),
        articleId,
        userId 
      });

    } catch (error) {
      console.error("Impact analysis error:", error);
      res.status(500).json({ error: "Failed to analyze impact" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
