// Only tools we can stand behind: guides where every fact cites a source, sourced
// dates, and personal trackers. Unsourced guides (written by an AI agent) stay out
// until each fact is checked against an official source.
// Each tool mounts only when opened, so browsing the catalog makes no requests.
import type { ComponentType } from "react"
import CivicElectionCountdown from "@/components/CivicElectionCountdown"
import CivicCivicGoals from "@/components/CivicCivicGoals"
import CivicChecklistWidget from "@/components/CivicChecklistWidget"
import CivicCivicNotes from "@/components/CivicCivicNotes"
import CivicVoterReminder from "@/components/CivicVoterReminder"
import CivicPetitionTracker from "@/components/CivicPetitionTracker"
import CivicBookmarks from "@/components/CivicBookmarks"
import PowerOutageGuide from "@/components/PowerOutageGuide"
import GovernmentHelplines from "@/components/GovernmentHelplines"

export type ResourceTab = "directory" | "voting" | "government" | "rights" | "housing" | "work" | "help" | "community" | "learn"
export interface ResourceTool { id: string; title: string; tab: ResourceTab; needsLocation: boolean; Component: ComponentType<any> }

export const resourceTools: ResourceTool[] = [
  { id: "CivicElectionCountdown", title: "Election countdown", tab: "voting", needsLocation: false, Component: CivicElectionCountdown },
  { id: "CivicCivicGoals", title: "My civic goals", tab: "learn", needsLocation: false, Component: CivicCivicGoals },
  { id: "CivicChecklistWidget", title: "Annual civic checklist", tab: "learn", needsLocation: false, Component: CivicChecklistWidget },
  { id: "CivicCivicNotes", title: "Civic notes", tab: "learn", needsLocation: false, Component: CivicCivicNotes },
  { id: "CivicVoterReminder", title: "Voter reminder", tab: "voting", needsLocation: false, Component: CivicVoterReminder },
  { id: "CivicPetitionTracker", title: "Petitions signed", tab: "learn", needsLocation: false, Component: CivicPetitionTracker },
  { id: "CivicBookmarks", title: "Civic bookmarks", tab: "learn", needsLocation: false, Component: CivicBookmarks },
  { id: "GovernmentHelplines", title: "National helplines", tab: "help", needsLocation: false, Component: GovernmentHelplines },
  { id: "PowerOutageGuide", title: "Power outages: how to report", tab: "community", needsLocation: false, Component: PowerOutageGuide },
]
