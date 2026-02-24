import { useState } from "react"
import { useLocation } from "wouter"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { ArrowLeft, HelpCircle, Search, ExternalLink, MessageCircle, Book, Users } from "lucide-react"

const faqItems = [
  {
    question: "How do I find my elected officials?",
    answer: "Use the 'Find Officials' button in the Civic Toolbox or the quick actions bar at the bottom of the screen. Enter your location to see your representatives at federal, state, and local levels."
  },
  {
    question: "How do I save articles for later?",
    answer: "Click the bookmark icon on any article card to save it to your reading list. Access your saved articles from the sidebar menu."
  },
  {
    question: "How does the personalized feed work?",
    answer: "Your feed is customized based on your interests and location. Update your preferences in Settings to see more relevant civic news."
  },
  {
    question: "How do I check my voter registration status?",
    answer: "Use the 'Voter Status' tool in the Civic Toolbox. You'll be directed to your state's official voter registration lookup service."
  },
  {
    question: "How do I report a community issue?",
    answer: "Click 'Report Issue' in the Civic Toolbox. Describe the issue and you'll receive guidance on the appropriate agency to contact."
  }
]

const resourceLinks = [
  {
    title: "USA.gov",
    description: "Official guide to government information and services",
    url: "https://www.usa.gov"
  },
  {
    title: "Vote.gov",
    description: "Voter registration and election information",
    url: "https://vote.gov"
  },
  {
    title: "Congress.gov",
    description: "Track federal legislation and congressional activity",
    url: "https://www.congress.gov"
  }
]

export default function HelpCenter() {
  const [, setLocation] = useLocation()
  const [searchQuery, setSearchQuery] = useState("")
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null)

  const filteredFaqs = faqItems.filter(
    item => 
      item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.answer.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card px-3 sm:px-6 py-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => setLocation('/')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-[#0A3161]" />
            <h1 className="text-xl font-semibold">Help Center</h1>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-3 sm:px-6 py-4 sm:py-8 max-w-4xl">
        <div className="grid gap-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search for help..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageCircle className="h-5 w-5 text-[#B31942]" />
                Frequently Asked Questions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {filteredFaqs.map((faq, index) => (
                <div 
                  key={index}
                  className="border rounded-md overflow-hidden"
                >
                  <button
                    className="w-full text-left p-4 hover-elevate flex items-center justify-between"
                    onClick={() => setExpandedFaq(expandedFaq === index ? null : index)}
                  >
                    <span className="font-medium">{faq.question}</span>
                    <span className="text-muted-foreground">
                      {expandedFaq === index ? '−' : '+'}
                    </span>
                  </button>
                  {expandedFaq === index && (
                    <div className="px-4 pb-4 text-sm text-muted-foreground">
                      {faq.answer}
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Book className="h-5 w-5 text-[#0A3161]" />
                Helpful Resources
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {resourceLinks.map((link, index) => (
                <a
                  key={index}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-3 rounded-md bg-muted/50 hover-elevate"
                >
                  <div>
                    <p className="font-medium">{link.title}</p>
                    <p className="text-sm text-muted-foreground">{link.description}</p>
                  </div>
                  <ExternalLink className="h-4 w-4 text-muted-foreground" />
                </a>
              ))}
            </CardContent>
          </Card>

          <Card className="border-[#0A3161]/20 bg-[#0A3161]/5">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <Users className="h-8 w-8 text-[#0A3161]" />
                <div>
                  <p className="font-medium">Need more help?</p>
                  <p className="text-sm text-muted-foreground">
                    Citizai is designed to make civic engagement easier. Explore the app to discover all available features.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
