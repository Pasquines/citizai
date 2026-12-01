import { Badge } from "@/components/ui/badge"
import { inferArticleTopics } from "@shared/feed-quality"
import { translateHomeTopic, useInterfaceLanguage } from "@/lib/interface-language"

/** Topic labels from the words in a title and summary (no AI), shared by articles, bills, rules and cases. */
export function TopicBadges({ title, summary, className = "" }: { title: string; summary?: string | null; className?: string }) {
  const language = useInterfaceLanguage()
  const topics = inferArticleTopics(title, summary ?? "")
  if (topics.length === 0) return null
  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`} aria-label={language === "es" ? "Temas" : "Topics"}>
      {topics.map((topic) => (
        <Badge key={topic} variant="secondary" className="rounded-md px-2.5 py-0.5 text-[11px] font-medium">
          {translateHomeTopic(topic, language)}
        </Badge>
      ))}
    </div>
  )
}
