// Tools with content we can stand behind: static guides, sourced dates and personal trackers.
// AI-generated tools stay out of the catalog until their content is sourced.
// Each tool mounts only when opened, so browsing the catalog makes no requests.
import type { ComponentType } from "react"
import CivicResourceLibrary from "@/components/CivicResourceLibrary"
import CivicGovAgencyGuide from "@/components/CivicGovAgencyGuide"
import CivicPartyFinder from "@/components/CivicPartyFinder"
import CivicElectionCountdown from "@/components/CivicElectionCountdown"
import CivicContactDirectory from "@/components/CivicContactDirectory"
import CivicVotingGuideStatic from "@/components/CivicVotingGuideStatic"
import CivicAmendmentTracker from "@/components/CivicAmendmentTracker"
import CivicHistoricalTimeline from "@/components/CivicHistoricalTimeline"
import CivicNewsSource from "@/components/CivicNewsSource"
import CivicCivicGoals from "@/components/CivicCivicGoals"
import CivicBillOfRights from "@/components/CivicBillOfRights"
import CivicRightsGuide from "@/components/CivicRightsGuide"
import CivicEmergencyContacts from "@/components/CivicEmergencyContacts"
import CivicChecklistWidget from "@/components/CivicChecklistWidget"
import CivicCivicNotes from "@/components/CivicCivicNotes"
import CivicVoterReminder from "@/components/CivicVoterReminder"
import CivicPetitionTracker from "@/components/CivicPetitionTracker"
import CivicQuiz from "@/components/CivicQuiz"
import CivicMediaLiteracy from "@/components/CivicMediaLiteracy"
import CivicMeetingFinder from "@/components/CivicMeetingFinder"
import CivicLocalNewsMap from "@/components/CivicLocalNewsMap"
import CivicParticipationMap from "@/components/CivicParticipationMap"
import CivicPowerRanking from "@/components/CivicPowerRanking"
import CivicBookmarks from "@/components/CivicBookmarks"
import PowerOutageGuide from "@/components/PowerOutageGuide"

export type ResourceTab = "directory" | "voting" | "government" | "rights" | "housing" | "work" | "help" | "community" | "learn"
export interface ResourceTool { id: string; title: string; tab: ResourceTab; needsLocation: boolean; Component: ComponentType<any> }

export const resourceTools: ResourceTool[] = [
  { id: "CivicResourceLibrary", title: "Civic resource library", tab: "directory", needsLocation: false, Component: CivicResourceLibrary },
  { id: "CivicGovAgencyGuide", title: "Federal agency directory", tab: "directory", needsLocation: false, Component: CivicGovAgencyGuide },
  { id: "CivicPartyFinder", title: "U.S. political parties", tab: "voting", needsLocation: false, Component: CivicPartyFinder },
  { id: "CivicElectionCountdown", title: "Election countdown", tab: "voting", needsLocation: false, Component: CivicElectionCountdown },
  { id: "CivicContactDirectory", title: "Government contact directory", tab: "directory", needsLocation: false, Component: CivicContactDirectory },
  { id: "CivicVotingGuideStatic", title: "Voting step-by-step guide", tab: "voting", needsLocation: false, Component: CivicVotingGuideStatic },
  { id: "CivicAmendmentTracker", title: "Key constitutional amendments", tab: "learn", needsLocation: false, Component: CivicAmendmentTracker },
  { id: "CivicHistoricalTimeline", title: "U.S. civic history timeline", tab: "learn", needsLocation: false, Component: CivicHistoricalTimeline },
  { id: "CivicNewsSource", title: "Trusted civic news sources", tab: "directory", needsLocation: false, Component: CivicNewsSource },
  { id: "CivicCivicGoals", title: "My civic goals", tab: "learn", needsLocation: false, Component: CivicCivicGoals },
  { id: "CivicBillOfRights", title: "Bill of Rights — quick reference", tab: "learn", needsLocation: false, Component: CivicBillOfRights },
  { id: "CivicRightsGuide", title: "Know your rights", tab: "rights", needsLocation: false, Component: CivicRightsGuide },
  { id: "CivicEmergencyContacts", title: "Government helplines", tab: "directory", needsLocation: false, Component: CivicEmergencyContacts },
  { id: "CivicChecklistWidget", title: "Annual civic checklist", tab: "learn", needsLocation: false, Component: CivicChecklistWidget },
  { id: "CivicCivicNotes", title: "Civic notes", tab: "learn", needsLocation: false, Component: CivicCivicNotes },
  { id: "CivicVoterReminder", title: "Voter reminder", tab: "voting", needsLocation: false, Component: CivicVoterReminder },
  { id: "CivicPetitionTracker", title: "Petitions signed", tab: "learn", needsLocation: false, Component: CivicPetitionTracker },
  { id: "CivicQuiz", title: "Civic quiz results", tab: "learn", needsLocation: false, Component: CivicQuiz },
  { id: "CivicMediaLiteracy", title: "Media literacy guide", tab: "learn", needsLocation: false, Component: CivicMediaLiteracy },
  { id: "CivicMeetingFinder", title: "Find public meetings", tab: "government", needsLocation: false, Component: CivicMeetingFinder },
  { id: "CivicLocalNewsMap", title: "Trusted news sources", tab: "directory", needsLocation: false, Component: CivicLocalNewsMap },
  { id: "CivicParticipationMap", title: "Civic participation tools", tab: "directory", needsLocation: false, Component: CivicParticipationMap },
  { id: "CivicPowerRanking", title: "Who represents you", tab: "government", needsLocation: false, Component: CivicPowerRanking },
  { id: "CivicBookmarks", title: "Civic bookmarks", tab: "learn", needsLocation: false, Component: CivicBookmarks },
  { id: "PowerOutageGuide", title: "Power outages: how to report", tab: "community", needsLocation: false, Component: PowerOutageGuide },
]
