import { defineConfig } from "vitest/config";
import path from "node:path";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client/src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets"),
    },
  },
  test: {
    setupFiles: ["client/src/test/motion-dom-setup.ts"],
    include: ["server/legislation/**/*.test.ts", "server/ai-routes.test.ts", "server/ai-contracts.test.ts", "server/shared-ai-cache.test.ts", "server/article-ai.test.ts", "server/article-personalization.test.ts", "server/news-feeds.test.ts", "server/get-involved.test.ts", "server/ui-translate.test.ts", "server/federal-status.test.ts", "server/calendar-import.test.ts", "server/civic-feed.test.ts", "server/calendar-output.test.ts", "server/public-records.test.ts", "server/custom-sources.test.ts", "server/social-feeds.test.ts", "server/retired-ai.test.ts", "server/weather-alerts.test.ts", "server/weather-now.test.ts", "server/representatives.test.ts", "server/usage.test.ts", "server/account.test.ts", "server/feedback.test.ts", "server/event-sharing.test.ts", "server/dc-anc.test.ts", "server/dc-officials.test.ts", "server/ai-off.test.ts", "server/rss-output.test.ts", "server/news-refresh.test.ts", "server/push.test.ts", "server/local-government.test.ts", "server/tribal-nations.test.ts", "server/dc-public-meetings.test.ts", "server/va-comment-forums.test.ts", "server/public-pages.test.ts", "server/credits.test.ts", "server/ai-budget.test.ts", "server/feed-cards.test.ts", "client/src/lib/browser-data.test.ts", "client/src/lib/office-titles.test.ts", "client/src/components/VoterStatusModal.test.ts", "shared/**/*.test.ts", "client/src/**/*.test.tsx", "client/src/content/*.test.ts"],
  },
});