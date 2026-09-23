import { useState } from "react"
import { useLocation } from "wouter"
import { useQuery } from "@tanstack/react-query"
import { useUser } from "@clerk/react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { ArrowLeft, Library, ExternalLink, Globe, Building, Vote, Scale, Users, Search, Phone, HeartHandshake, BookOpen, Landmark, MapPin } from "lucide-react"
import LocalResourcesWidget from "@/components/LocalResourcesWidget"
import CivicResourceLibrary from "@/components/CivicResourceLibrary"
import CivicGovAgencyGuide from "@/components/CivicGovAgencyGuide"
import CivicPartyFinder from "@/components/CivicPartyFinder"
import CivicTaxpayerReceipt from "@/components/CivicTaxpayerReceipt"
import CivicElectionCountdown from "@/components/CivicElectionCountdown"
import CivicContactDirectory from "@/components/CivicContactDirectory"
import CivicSocialShare from "@/components/CivicSocialShare"
import CivicVotingGuideStatic from "@/components/CivicVotingGuideStatic"
import CivicAmendmentTracker from "@/components/CivicAmendmentTracker"
import CivicLegislatorSearch from "@/components/CivicLegislatorSearch"
import CivicCivicQuiz from "@/components/CivicCivicQuiz"
import CivicHistoricalTimeline from "@/components/CivicHistoricalTimeline"
import CivicBudgetBreakdown from "@/components/CivicBudgetBreakdown"
import CivicNewsSource from "@/components/CivicNewsSource"
import CivicLocalPolitics from "@/components/CivicLocalPolitics"
import CivicSchoolBoardTracker from "@/components/CivicSchoolBoardTracker"
import CivicHousingPolicy from "@/components/CivicHousingPolicy"
import CivicEnvironmentTracker from "@/components/CivicEnvironmentTracker"
import CivicPublicMeetings from "@/components/CivicPublicMeetings"
import CivicGrantFinder from "@/components/CivicGrantFinder"
import CivicSafetyAlert from "@/components/CivicSafetyAlert"
import CivicTransportationTracker from "@/components/CivicTransportationTracker"
import CivicHealthServices from "@/components/CivicHealthServices"
import CivicJobsBoard from "@/components/CivicJobsBoard"
import CivicPollMonitor from "@/components/CivicPollMonitor"
import CivicWaterQuality from "@/components/CivicWaterQuality"
import CivicPropTracker from "@/components/CivicPropTracker"
import CivicRentControl from "@/components/CivicRentControl"
import CivicCrimeStats from "@/components/CivicCrimeStats"
import CivicElectionCalendar from "@/components/CivicElectionCalendar"
import CivicLocalBusiness from "@/components/CivicLocalBusiness"
import CivicSeniorServices from "@/components/CivicSeniorServices"
import CivicImmigrantResources from "@/components/CivicImmigrantResources"
import CivicDisasterPrep from "@/components/CivicDisasterPrep"
import CivicLegalAid from "@/components/CivicLegalAid"
import CivicChildcareResources from "@/components/CivicChildcareResources"
import CivicVeteranBenefits from "@/components/CivicVeteranBenefits"
import CivicFoodAssistance from "@/components/CivicFoodAssistance"
import CivicEnergyAssistance from "@/components/CivicEnergyAssistance"
import CivicAccessibilityGuide from "@/components/CivicAccessibilityGuide"
import CivicParksRecreation from "@/components/CivicParksRecreation"
import CivicLibraryServices from "@/components/CivicLibraryServices"
import CivicTaxHelper from "@/components/CivicTaxHelper"
import CivicBudgetTracker from "@/components/CivicBudgetTracker"
import CivicPermitTracker from "@/components/CivicPermitTracker"
import CivicContractorLookup from "@/components/CivicContractorLookup"
import CivicNeighborhoodWatch from "@/components/CivicNeighborhoodWatch"
import CivicVotingGuide from "@/components/CivicVotingGuide"
import CivicInfrastructureMap from "@/components/CivicInfrastructureMap"
import CivicSchoolInfo from "@/components/CivicSchoolInfo"
import CivicAnimalServices from "@/components/CivicAnimalServices"
import CivicRecyclingGuide from "@/components/CivicRecyclingGuide"
import CivicPublicTransit from "@/components/CivicPublicTransit"
import CivicJobCenter from "@/components/CivicJobCenter"
import CivicHealthClinics from "@/components/CivicHealthClinics"
import CivicHousingAuthority from "@/components/CivicHousingAuthority"
import CivicCrisisLines from "@/components/CivicCrisisLines"
import CivicSmallBusiness from "@/components/CivicSmallBusiness"
import CivicGrants from "@/components/CivicGrants"
import CivicEnvironment from "@/components/CivicEnvironment"
import CivicCommunityEvents from "@/components/CivicCommunityEvents"
import CivicVolunteer from "@/components/CivicVolunteer"
import CivicYouthPrograms from "@/components/CivicYouthPrograms"
import CivicSeniorTransportation from "@/components/CivicSeniorTransportation"
import CivicNeighborhoodImprovement from "@/components/CivicNeighborhoodImprovement"
import CivicBookmarks from "@/components/CivicBookmarks"
import CivicCouncilMeetings from "@/components/CivicCouncilMeetings"
import CivicPropertyTax from "@/components/CivicPropertyTax"
import CivicUtilityHelp from "@/components/CivicUtilityHelp"
import CivicBudgetSnapshot from "@/components/CivicBudgetSnapshot"
import CivicPermitGuide from "@/components/CivicPermitGuide"
import CivicTenantRights from "@/components/CivicTenantRights"
import CivicCareerTraining from "@/components/CivicCareerTraining"
import CivicMentalHealthResources from "@/components/CivicMentalHealthResources"
import CivicAccessToJustice from "@/components/CivicAccessToJustice"
import CivicPublicRecords from "@/components/CivicPublicRecords"
import CivicDisabilityServices from "@/components/CivicDisabilityServices"
import CivicLocalElections from "@/components/CivicLocalElections"
import CivicNeighborhoodProfile from "@/components/CivicNeighborhoodProfile"
import CivicSmallClaims from "@/components/CivicSmallClaims"
import CivicOpenData from "@/components/CivicOpenData"
import CivicCommunityLand from "@/components/CivicCommunityLand"
import CivicTaxCredits from "@/components/CivicTaxCredits"
import CivicBudgetSimulator from "@/components/CivicBudgetSimulator"
import CivicGreenInitiatives from "@/components/CivicGreenInitiatives"
import CivicFlashcards from "@/components/CivicFlashcards"
import CivicHousingMarket from "@/components/CivicHousingMarket"
import CivicParentingResources from "@/components/CivicParentingResources"
import CivicHealthInsurance from "@/components/CivicHealthInsurance"
import CivicLanguageLearning from "@/components/CivicLanguageLearning"
import CivicCrimePrevention from "@/components/CivicCrimePrevention"
import CivicAirQuality from "@/components/CivicAirQuality"
import CivicMutualAid from "@/components/CivicMutualAid"
import CivicGovernmentJobs from "@/components/CivicGovernmentJobs"
import CivicFinancialLiteracy from "@/components/CivicFinancialLiteracy"
import CivicParksFinder from "@/components/CivicParksFinder"
import CivicSocialBenefits from "@/components/CivicSocialBenefits"
import CivicCivicGoals from "@/components/CivicCivicGoals"
import CivicPhoneDirectory from "@/components/CivicPhoneDirectory"
import CivicWaterUtility from "@/components/CivicWaterUtility"
import CivicVoterRegistration from "@/components/CivicVoterRegistration"
import CivicLocalLegislation from "@/components/CivicLocalLegislation"
import CivicRentAssistance from "@/components/CivicRentAssistance"
import CivicImmigrationResources from "@/components/CivicImmigrationResources"
import CivicBoardsCommissions from "@/components/CivicBoardsCommissions"
import CivicPublicComment from "@/components/CivicPublicComment"
import CivicNonprofitDirectory from "@/components/CivicNonprofitDirectory"
import CivicSeniorServicesHub from "@/components/CivicSeniorServicesHub"
import CivicSchoolResources from "@/components/CivicSchoolResources"
import CivicSubstanceAbuse from "@/components/CivicSubstanceAbuse"
import CivicCommunityDevelopment from "@/components/CivicCommunityDevelopment"
import CivicFoodSecurity from "@/components/CivicFoodSecurity"
import CivicClimateAction from "@/components/CivicClimateAction"
import CivicHomelessResources from "@/components/CivicHomelessResources"
import CivicCitizenJournalism from "@/components/CivicCitizenJournalism"
import CivicTransportationGuide from "@/components/CivicTransportationGuide"
import CivicSBAResources from "@/components/CivicSBAResources"
import CivicLibraryResources from "@/components/CivicLibraryResources"
import CivicAccessibilityMap from "@/components/CivicAccessibilityMap"
import CivicOpenMeetings from "@/components/CivicOpenMeetings"
import CivicNeighborhoodGrants from "@/components/CivicNeighborhoodGrants"
import CivicCivilRights from "@/components/CivicCivilRights"
import CivicPetLicensing from "@/components/CivicPetLicensing"
import CivicDomesticViolence from "@/components/CivicDomesticViolence"
import CivicArtsDirectory from "@/components/CivicArtsDirectory"
import CivicLanguageServices from "@/components/CivicLanguageServices"
import CivicTaxPrepResources from "@/components/CivicTaxPrepResources"
import CivicVeteranServices from "@/components/CivicVeteranServices"
import CivicYouthActivities from "@/components/CivicYouthActivities"
import CivicWasteRecycling from "@/components/CivicWasteRecycling"
import CivicHousingInspection from "@/components/CivicHousingInspection"
import CivicFireSafety from "@/components/CivicFireSafety"
import CivicCommunityHealth from "@/components/CivicCommunityHealth"
import CivicEvictionProtection from "@/components/CivicEvictionProtection"
import CivicElderCare from "@/components/CivicElderCare"
import CivicCrimeReport from "@/components/CivicCrimeReport"
import CivicDigitalLiteracy from "@/components/CivicDigitalLiteracy"
import CivicEnvironmentalJustice from "@/components/CivicEnvironmentalJustice"
import CivicParkingGuide from "@/components/CivicParkingGuide"
import CivicJobTraining from "@/components/CivicJobTraining"
import CivicConsumerProtection from "@/components/CivicConsumerProtection"
import CivicNoiseOrdinance from "@/components/CivicNoiseOrdinance"
import CivicFloodInfo from "@/components/CivicFloodInfo"
import CivicImmigrantServices from "@/components/CivicImmigrantServices"
import CivicSmallBizSupport from "@/components/CivicSmallBizSupport"
import CivicMentalHealth from "@/components/CivicMentalHealth"
import CivicBroadbandAccess from "@/components/CivicBroadbandAccess"
import CivicExpungement from "@/components/CivicExpungement"
import CivicRoadRepair from "@/components/CivicRoadRepair"
import CivicJuryDuty from "@/components/CivicJuryDuty"
import CivicAdultEducation from "@/components/CivicAdultEducation"
import CivicChildSupport from "@/components/CivicChildSupport"
import CivicPublicLibrary from "@/components/CivicPublicLibrary"
import CivicBirthDeath from "@/components/CivicBirthDeath"
import CivicLandlordTenant from "@/components/CivicLandlordTenant"
import CivicNaloxone from "@/components/CivicNaloxone"
import CivicHousingSearch from "@/components/CivicHousingSearch"
import CivicGunSafety from "@/components/CivicGunSafety"
import CivicSeniorBenefits from "@/components/CivicSeniorBenefits"
import CivicWaterQualityReport from "@/components/CivicWaterQualityReport"
import CivicSocialSecurity from "@/components/CivicSocialSecurity"
import CivicFosterCare from "@/components/CivicFosterCare"
import CivicWorkersComp from "@/components/CivicWorkersComp"
import CivicFamilyLeave from "@/components/CivicFamilyLeave"
import CivicMedicaidEnrollment from "@/components/CivicMedicaidEnrollment"
import CivicFAFSA from "@/components/CivicFAFSA"
import CivicTaxPrepHelp from "@/components/CivicTaxPrepHelp"
import CivicClimateResilience from "@/components/CivicClimateResilience"
import CivicImmigrationCourt from "@/components/CivicImmigrationCourt"
import CivicPriceTransparency from "@/components/CivicPriceTransparency"
import CivicFoodInspection from "@/components/CivicFoodInspection"
import CivicReentryServices from "@/components/CivicReentryServices"
import CivicLanguageAccess from "@/components/CivicLanguageAccess"
import CivicGovTransparency from "@/components/CivicGovTransparency"
import CivicJuvenileJustice from "@/components/CivicJuvenileJustice"
import CivicPollutionReport from "@/components/CivicPollutionReport"
import CivicDisabilityEmployment from "@/components/CivicDisabilityEmployment"
import CivicIdentityTheft from "@/components/CivicIdentityTheft"
import CivicAdvanceDirective from "@/components/CivicAdvanceDirective"
import CivicBenefitAppeals from "@/components/CivicBenefitAppeals"
import CivicGigWorkerRights from "@/components/CivicGigWorkerRights"
import CivicConsumerDebt from "@/components/CivicConsumerDebt"
import CivicPublicSafety from "@/components/CivicPublicSafety"
import CivicCourtsGuide from "@/components/CivicCourtsGuide"
import CivicTransitAccess from "@/components/CivicTransitAccess"
import CivicSeniorHousing from "@/components/CivicSeniorHousing"
import CivicDigitalAccess from "@/components/CivicDigitalAccess"
import CivicHousingVoucher from "@/components/CivicHousingVoucher"
import CivicUnemploymentInsurance from "@/components/CivicUnemploymentInsurance"
import CivicPrescriptionDrugs from "@/components/CivicPrescriptionDrugs"
import CivicCriminalRecord from "@/components/CivicCriminalRecord"
import CivicPrisonVisitation from "@/components/CivicPrisonVisitation"
import CivicMentalHealthCourt from "@/components/CivicMentalHealthCourt"
import CivicDisasterRelief from "@/components/CivicDisasterRelief"
import CivicBusinessLicense from "@/components/CivicBusinessLicense"
import CivicCivicTech from "@/components/CivicCivicTech"
import CivicNaturalization from "@/components/CivicNaturalization"
import CivicRuralAid from "@/components/CivicRuralAid"
import CivicHeatRelief from "@/components/CivicHeatRelief"
import CivicWageTheft from "@/components/CivicWageTheft"
import CivicMortgage from "@/components/CivicMortgage"
import CivicPublicHealth from "@/components/CivicPublicHealth"
import CivicStudentLoan from "@/components/CivicStudentLoan"
import CivicBankruptcy from "@/components/CivicBankruptcy"
import CivicCommunityGarden from "@/components/CivicCommunityGarden"
import CivicIndigenous from "@/components/CivicIndigenous"
import CivicPrivacy from "@/components/CivicPrivacy"
import CivicCaregiver from "@/components/CivicCaregiver"
import CivicRefugee from "@/components/CivicRefugee"
import CivicUnhoused from "@/components/CivicUnhoused"
import CivicTrafficking from "@/components/CivicTrafficking"
import CivicSpecialEd from "@/components/CivicSpecialEd"
import CivicNonprofit from "@/components/CivicNonprofit"
import CivicOccupationalLicense from "@/components/CivicOccupationalLicense"
import CivicOpenRecords from "@/components/CivicOpenRecords"
import CivicAdoption from "@/components/CivicAdoption"
import CivicCustody from "@/components/CivicCustody"
import CivicZoning from "@/components/CivicZoning"
import CivicBicycleRights from "@/components/CivicBicycleRights"
import CivicCodeEnforcement from "@/components/CivicCodeEnforcement"
import CivicPedestrianRights from "@/components/CivicPedestrianRights"
import CivicCriminalJusticeReform from "@/components/CivicCriminalJusticeReform"
import CivicPublicDefender from "@/components/CivicPublicDefender"
import CivicScamPrevention from "@/components/CivicScamPrevention"
import CivicWorkplaceSafety from "@/components/CivicWorkplaceSafety"
import CivicHateCrime from "@/components/CivicHateCrime"
import CivicPoliceAccountability from "@/components/CivicPoliceAccountability"
import CivicMinimumWage from "@/components/CivicMinimumWage"
import CivicUnionRights from "@/components/CivicUnionRights"
import CivicFreelancerRights from "@/components/CivicFreelancerRights"
import CivicMedicareHelp from "@/components/CivicMedicareHelp"
import CivicForeclosurePrevention from "@/components/CivicForeclosurePrevention"
import CivicMilitarySCRA from "@/components/CivicMilitarySCRA"
import CivicOpenMeetingLaw from "@/components/CivicOpenMeetingLaw"
import CivicBailProcess from "@/components/CivicBailProcess"
import CivicParoleProbation from "@/components/CivicParoleProbation"
import CivicSecurityDeposit from "@/components/CivicSecurityDeposit"
import CivicFirstAmendment from "@/components/CivicFirstAmendment"
import CivicCollegeRights from "@/components/CivicCollegeRights"
import CivicDataPrivacy from "@/components/CivicDataPrivacy"
import CivicBallotInitiative from "@/components/CivicBallotInitiative"
import CivicGerrymandering from "@/components/CivicGerrymandering"
import CivicCampaignFinance from "@/components/CivicCampaignFinance"
import CivicLeadExposure from "@/components/CivicLeadExposure"
import CivicWildfirePrep from "@/components/CivicWildfirePrep"
import CivicTermLimits from "@/components/CivicTermLimits"
import CivicHurricanePrep from "@/components/CivicHurricanePrep"
import CivicEarthquakePrep from "@/components/CivicEarthquakePrep"
import CivicLGBTQRights from "@/components/CivicLGBTQRights"
import CivicCreditRights from "@/components/CivicCreditRights"
import CivicUrbanPlanning from "@/components/CivicUrbanPlanning"
import CivicProSeLitigation from "@/components/CivicProSeLitigation"
import CivicFoodBankFinder from "@/components/CivicFoodBankFinder"
import CivicRecordSealing from "@/components/CivicRecordSealing"
import CivicBikeRights from "@/components/CivicBikeRights"
import CivicAnimalRights from "@/components/CivicAnimalRights"
import CivicGovAuditRights from "@/components/CivicGovAuditRights"
import CivicWhistleblower from "@/components/CivicWhistleblower"
import CivicCannabisLaws from "@/components/CivicCannabisLaws"
import CivicSpecialEdRights from "@/components/CivicSpecialEdRights"
import CivicCoastalAccess from "@/components/CivicCoastalAccess"
import CivicLaborOrganizing from "@/components/CivicLaborOrganizing"
import CivicHuntingFishing from "@/components/CivicHuntingFishing"
import CivicFirearmRights from "@/components/CivicFirearmRights"
import CivicApprenticeships from "@/components/CivicApprenticeships"
import CivicMediationADR from "@/components/CivicMediationADR"
import CivicEminentDomain from "@/components/CivicEminentDomain"
import CivicProbateEstate from "@/components/CivicProbateEstate"
import CivicDeathRecords from "@/components/CivicDeathRecords"
import CivicTaxAppeal from "@/components/CivicTaxAppeal"
import CivicPaydayLoans from "@/components/CivicPaydayLoans"
import CivicSolarEnergy from "@/components/CivicSolarEnergy"
import CivicMuniBonds from "@/components/CivicMuniBonds"
import CivicWildlifeConservation from "@/components/CivicWildlifeConservation"
import CivicVaccinePolicy from "@/components/CivicVaccinePolicy"
import CivicSurveillanceRights from "@/components/CivicSurveillanceRights"
import CivicPetitionRights from "@/components/CivicPetitionRights"
import CivicBorderRights from "@/components/CivicBorderRights"
import CivicDMVRights from "@/components/CivicDMVRights"
import CivicLobbyingEthics from "@/components/CivicLobbyingEthics"
import CivicNonprofitRights from "@/components/CivicNonprofitRights"
import CivicHOARights from "@/components/CivicHOARights"
import CivicCybersecurity from "@/components/CivicCybersecurity"
import CivicInternRights from "@/components/CivicInternRights"
import CivicHousingDiscrimination from "@/components/CivicHousingDiscrimination"
import CivicGunViolencePrevention from "@/components/CivicGunViolencePrevention"
import CivicPestControl from "@/components/CivicPestControl"
import CivicPrisonerRights from "@/components/CivicPrisonerRights"
import CivicSelectiveService from "@/components/CivicSelectiveService"
import CivicPublicComments from "@/components/CivicPublicComments"
import CivicCryptoRights from "@/components/CivicCryptoRights"
import CivicLemonLaw from "@/components/CivicLemonLaw"
import CivicSmokingOrdinances from "@/components/CivicSmokingOrdinances"
import CivicArbitration from "@/components/CivicArbitration"
import CivicHospitalBilling from "@/components/CivicHospitalBilling"
import CivicTolls from "@/components/CivicTolls"
import CivicGrandparentsRights from "@/components/CivicGrandparentsRights"
import CivicRestorativeJustice from "@/components/CivicRestorativeJustice"
import CivicTenantOrganizing from "@/components/CivicTenantOrganizing"
import CivicKinshipCare from "@/components/CivicKinshipCare"
import CivicAirlineRights from "@/components/CivicAirlineRights"
import CivicGovernmentContracts from "@/components/CivicGovernmentContracts"
import CivicWorkerCooperatives from "@/components/CivicWorkerCooperatives"
import CivicTrafficViolations from "@/components/CivicTrafficViolations"
import CivicRealEstateScams from "@/components/CivicRealEstateScams"
import CivicDeedRestrictions from "@/components/CivicDeedRestrictions"
import CivicMedicalDebt from "@/components/CivicMedicalDebt"
import CivicParentRights from "@/components/CivicParentRights"
import CivicCreditReport from "@/components/CivicCreditReport"
import CivicBailSystem from "@/components/CivicBailSystem"
import CivicDebtCollection from "@/components/CivicDebtCollection"
import CivicRideshare from "@/components/CivicRideshare"
import CivicAntiSLAPP from "@/components/CivicAntiSLAPP"
import CivicSocialMediaRights from "@/components/CivicSocialMediaRights"
import CivicSportsBetting from "@/components/CivicSportsBetting"
import CivicTravelRights from "@/components/CivicTravelRights"
import CivicAutoRepair from "@/components/CivicAutoRepair"
import CivicWorkplacePrivacy from "@/components/CivicWorkplacePrivacy"
import CivicTradeLaw from "@/components/CivicTradeLaw"
import CivicDeafRights from "@/components/CivicDeafRights"
import CivicAgeDiscrimination from "@/components/CivicAgeDiscrimination"
import CivicPatentRights from "@/components/CivicPatentRights"
import CivicStudentDebt from "@/components/CivicStudentDebt"
import CivicCopyrightBasics from "@/components/CivicCopyrightBasics"
import CivicReligiousLiberty from "@/components/CivicReligiousLiberty"
import CivicHazardousWaste from "@/components/CivicHazardousWaste"
import CivicPensionRights from "@/components/CivicPensionRights"
import CivicFarmWorkerRights from "@/components/CivicFarmWorkerRights"
import CivicServiceAnimals from "@/components/CivicServiceAnimals"
import CivicPressRights from "@/components/CivicPressRights"
import CivicZeroWaste from "@/components/CivicZeroWaste"
import CivicShortTermRental from "@/components/CivicShortTermRental"
import CivicMobileHome from "@/components/CivicMobileHome"
import CivicHousingCoop from "@/components/CivicHousingCoop"
import CivicBillOfRights from "@/components/CivicBillOfRights"
import CivicCandidateCompare from "@/components/CivicCandidateCompare"
import CivicChecklistWidget from "@/components/CivicChecklistWidget"
import CivicCivicNotes from "@/components/CivicCivicNotes"
import CivicEmergencyContacts from "@/components/CivicEmergencyContacts"
import CivicGoalSetter from "@/components/CivicGoalSetter"
import CivicLocalNewsMap from "@/components/CivicLocalNewsMap"
import CivicMediaLiteracy from "@/components/CivicMediaLiteracy"
import CivicMeetingFinder from "@/components/CivicMeetingFinder"
import CivicNewsletterSignup from "@/components/CivicNewsletterSignup"
import CivicParticipationMap from "@/components/CivicParticipationMap"
import CivicPetitionTracker from "@/components/CivicPetitionTracker"
import CivicPolicyExplainer from "@/components/CivicPolicyExplainer"
import CivicPowerRanking from "@/components/CivicPowerRanking"
import CivicQuiz from "@/components/CivicQuiz"
import CivicRightsGuide from "@/components/CivicRightsGuide"
import CivicStatsBanner from "@/components/CivicStatsBanner"
import CivicVoterReminder from "@/components/CivicVoterReminder"
import CivicWritingAssistant from "@/components/CivicWritingAssistant"

const resourceCategories = [
  {
    title: "Government services",
    icon: Building,
    description: "Access official federal, state, and local government portals",
    resources: [
      { name: "USA.gov", description: "Official US government services and information", url: "https://www.usa.gov", badge: "Federal" },
      { name: "Benefits.gov", description: "Find government benefits you may be eligible for", url: "https://www.benefits.gov", badge: "Federal" },
      { name: "USAGov en Español", description: "Servicios del gobierno de EE.UU. en español", url: "https://www.usa.gov/es", badge: "Federal" },
      { name: "Puerto Rico Government", description: "Official PR government portal (Estado Libre Asociado)", url: "https://www.pr.gov", badge: "Puerto Rico" },
      { name: "DC.gov", description: "Official District of Columbia government services", url: "https://dc.gov", badge: "DC" },
      { name: "MyMoney.gov", description: "Federal financial literacy resources", url: "https://www.mymoney.gov", badge: "Federal" },
    ]
  },
  {
    title: "Voting & elections",
    icon: Vote,
    description: "Everything you need to register, prepare, and vote",
    resources: [
      { name: "Vote.gov", description: "Official US voter registration and election guide", url: "https://vote.gov", badge: "Official" },
      { name: "Ballotpedia", description: "Encyclopedia of American politics and elections", url: "https://ballotpedia.org", badge: "Nonpartisan" },
      { name: "Vote Smart", description: "Research candidates and elected officials", url: "https://justfacts.votesmart.org", badge: "Nonpartisan" },
      { name: "NASS Voter Registration", description: "Find your state's voter registration portal", url: "https://www.nass.org/can-I-vote", badge: "State" },
      { name: "When To Vote", description: "Election dates for every state and territory", url: "https://whentovote.org", badge: "Dates" },
      { name: "Puerto Rico CEE", description: "Comisión Estatal de Elecciones de Puerto Rico", url: "https://consulta.ceepur.org", badge: "Puerto Rico" },
    ]
  },
  {
    title: "Legislation & courts",
    icon: Scale,
    description: "Track laws, bills, and legal resources",
    resources: [
      { name: "Congress.gov", description: "Track federal bills, laws, and congressional records", url: "https://www.congress.gov", badge: "Federal" },
      { name: "GovTrack", description: "Track bills, votes, and congressional activity", url: "https://www.govtrack.us", badge: "Tracker" },
      { name: "OpenSecrets", description: "Money in politics — campaign finance data", url: "https://www.opensecrets.org", badge: "Transparency" },
      { name: "Supreme Court", description: "Official US Supreme Court opinions and cases", url: "https://www.supremecourt.gov", badge: "Federal" },
      { name: "Regulations.gov", description: "Comment on proposed federal regulations", url: "https://www.regulations.gov", badge: "Federal" },
      { name: "Legiscan", description: "Real-time tracking of state legislation", url: "https://legiscan.com", badge: "State" },
    ]
  },
  {
    title: "Federal agencies",
    icon: Landmark,
    description: "Direct access to key federal agencies and services",
    resources: [
      { name: "IRS.gov", description: "Internal Revenue Service — taxes and refunds", url: "https://www.irs.gov", badge: "Federal" },
      { name: "SSA.gov", description: "Social Security Administration benefits", url: "https://www.ssa.gov", badge: "Federal" },
      { name: "Medicare.gov", description: "Medicare coverage and enrollment", url: "https://www.medicare.gov", badge: "Federal" },
      { name: "HUD.gov", description: "Housing and Urban Development — housing assistance", url: "https://www.hud.gov", badge: "Federal" },
      { name: "EPA.gov", description: "Environmental Protection Agency resources", url: "https://www.epa.gov", badge: "Federal" },
      { name: "FEMA.gov", description: "Disaster assistance and emergency preparedness", url: "https://www.fema.gov", badge: "Federal" },
    ]
  },
  {
    title: "Civic engagement",
    icon: HeartHandshake,
    description: "Organizations that make it easier to participate in democracy",
    resources: [
      { name: "Rock the Vote", description: "Youth voter registration and engagement", url: "https://www.rockthevote.org", badge: "Nonpartisan" },
      { name: "League of Women Voters", description: "Nonpartisan voter education and advocacy", url: "https://www.lwv.org", badge: "Nonpartisan" },
      { name: "Common Cause", description: "Democracy reform and government accountability", url: "https://www.commoncause.org", badge: "Nonpartisan" },
      { name: "ACLU", description: "American Civil Liberties Union — know your rights", url: "https://www.aclu.org", badge: "Rights" },
      { name: "NAACP", description: "Civil rights and social justice resources", url: "https://www.naacp.org", badge: "Civil Rights" },
      { name: "National Civic League", description: "Community building and civic health resources", url: "https://www.nationalcivicleague.org", badge: "Community" },
    ]
  },
  {
    title: "Local & community",
    icon: MapPin,
    description: "Tools to find and engage with your local government",
    resources: [
      { name: "Find Your Local Government", description: "USA.gov directory of local government offices", url: "https://www.usa.gov/local-governments", badge: "Directory" },
      { name: "SeeClickFix", description: "Report neighborhood issues to local government", url: "https://seeclickfix.com", badge: "Tool" },
      { name: "Nextdoor", description: "Connect with neighbors and local community", url: "https://nextdoor.com", badge: "Community" },
      { name: "NeighborhoodScout", description: "Explore neighborhood data and statistics", url: "https://www.neighborhoodscout.com", badge: "Data" },
      { name: "VolunteerMatch", description: "Find local volunteer opportunities", url: "https://www.volunteermatch.org", badge: "Volunteer" },
      { name: "Public Meetings", description: "Find public meetings in your area via MeetingPages", url: "https://www.meetingpages.com", badge: "Meetings" },
    ]
  },
  {
    title: "Civic education",
    icon: BookOpen,
    description: "Learn how government works and your rights as a citizen",
    resources: [
      { name: "iCivics", description: "Free civics education games and resources", url: "https://www.icivics.org", badge: "Education" },
      { name: "Civics101 Podcast", description: "Easy-to-understand explanations of government", url: "https://www.civics101podcast.org", badge: "Podcast" },
      { name: "Street Law", description: "Know your legal rights in plain language", url: "https://www.streetlaw.org", badge: "Legal" },
      { name: "Khan Academy — Civics", description: "Free civics and US government courses", url: "https://www.khanacademy.org/humanities/us-government-and-civics", badge: "Free" },
      { name: "National Archives", description: "Access founding documents and US history", url: "https://www.archives.gov", badge: "History" },
      { name: "Census.gov", description: "US Census Bureau — population and community data", url: "https://www.census.gov", badge: "Data" },
    ]
  },
  {
    title: "Hotlines & direct help",
    icon: Phone,
    description: "Free phone and online resources for immediate civic assistance",
    resources: [
      { name: "2-1-1", description: "Dial 211 or visit 211.org for local community services", url: "https://www.211.org", badge: "Hotline" },
      { name: "Legal Services Corporation", description: "Free legal aid for low-income Americans", url: "https://www.lsc.gov/what-legal-aid/find-legal-aid", badge: "Legal Aid" },
      { name: "Law Help", description: "Find free or low-cost legal help in your state", url: "https://www.lawhelp.org", badge: "Legal Aid" },
      { name: "Benefits Finder", description: "Government benefits eligibility screening tool", url: "https://www.benefits.gov/benefit-finder", badge: "Benefits" },
      { name: "USA.gov Contact Center", description: "Call 1-844-USA-GOV1 for government information", url: "https://www.usa.gov/contact-center", badge: "Hotline" },
    ]
  },
]

export default function CivicResources() {
  const [, setLocation] = useLocation()
  const [searchQuery, setSearchQuery] = useState("")

  const { user: clerkUser, isLoaded: authLoaded } = useUser()
  const authUser = clerkUser ? { id: clerkUser.externalId ?? clerkUser.id } : null
  const authLoading = !authLoaded
  const { data: userProfile, isLoading: profileLoading } = useQuery<any>({
    queryKey: ["/api/user/preferences", authUser?.id],
    enabled: !!authUser?.id,
  })
  const userLocation = typeof userProfile?.location === "string" ? userProfile.location.trim() : ""
  const locationLoading = authLoading || profileLoading

  const filteredCategories = resourceCategories
    .map((cat) => ({
      ...cat,
      resources: cat.resources.filter(
        (r) =>
          !searchQuery.trim() ||
          r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          r.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
          cat.title.toLowerCase().includes(searchQuery.toLowerCase())
      ),
    }))
    .filter((cat) => cat.resources.length > 0)

  const totalResults = filteredCategories.reduce((sum, c) => sum + c.resources.length, 0)

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card px-3 sm:px-6 py-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => setLocation("/")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <Library className="h-5 w-5 text-[#0A3161]" />
            <h1 className="text-xl font-semibold">Civic resources</h1>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-3 sm:px-6 py-4 sm:py-8 max-w-4xl">
        <div className="grid gap-6">
          {/* Intro banner */}
          <Card className="border-blue-200 bg-blue-50 dark:bg-blue-950/40 dark:border-blue-800">
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0" />
                <span className="text-sm">
                  Curated links to trusted government, civic, and community resources. All external links open in a new tab.
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search resources…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="input-resources-search"
            />
          </div>

          {searchQuery && (
            <p className="text-sm text-muted-foreground -mt-2">
              {totalResults} result{totalResults !== 1 ? "s" : ""} for "{searchQuery}"
            </p>
          )}

          {filteredCategories.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <Library className="h-8 w-8 mx-auto mb-2 opacity-40" />
              <p>No resources found for "{searchQuery}".</p>
            </div>
          )}

          {/* Categories */}
          {filteredCategories.map((category, index) => (
            <Card key={index}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <category.icon className="h-5 w-5 text-[#0A3161] shrink-0" />
                  {category.title}
                </CardTitle>
                {category.description && (
                  <p className="text-sm text-muted-foreground">{category.description}</p>
                )}
              </CardHeader>
              <CardContent className="space-y-2">
                {category.resources.map((resource, rIndex) => (
                  <a
                    key={rIndex}
                    href={resource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-3 rounded-md bg-muted/40 hover-elevate gap-3"
                    data-testid={`resource-link-${resource.name.replace(/\s/g, "-").toLowerCase()}`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-medium text-sm">{resource.name}</p>
                        <Badge variant="outline" className="text-xs shrink-0">{resource.badge}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{resource.description}</p>
                    </div>
                    <ExternalLink className="h-4 w-4 text-muted-foreground shrink-0" />
                  </a>
                ))}
              </CardContent>
            </Card>
          ))}

          {/* Local resources via AI */}
          {locationLoading ? null : userLocation ? (
            <LocalResourcesWidget location={userLocation} />
          ) : (
            <Card>
              <CardContent className="pt-4 pb-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-muted-foreground">Add your location to see local resources</p>
                  <Button variant="outline" size="sm" onClick={() => setLocation("/onboarding")}>
                    Add location
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Footer tip */}
          <Card>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-3">
                <Users className="h-5 w-5 text-muted-foreground shrink-0" />
                <p className="text-sm text-muted-foreground">
                  Missing a resource? Use the Civic Chat on your dashboard to get AI-powered guidance on any civic question.
                </p>
              </div>
            </CardContent>
          </Card>

          <CivicResourceLibrary />

          <CivicGovAgencyGuide />

          <CivicPartyFinder />

          <CivicElectionCountdown />

          <CivicTaxpayerReceipt />

          <CivicContactDirectory />

          <CivicVotingGuideStatic />

          <CivicAmendmentTracker />

          <CivicLegislatorSearch />

          <CivicCivicQuiz />

          <CivicHistoricalTimeline />

          {userLocation && (
            <>
          <CivicBudgetBreakdown location={userLocation} />

            </>
          )}
          <CivicNewsSource />
          {userLocation && (
            <>

          <CivicLocalPolitics location={userLocation} />

          <CivicSchoolBoardTracker location={userLocation} />

          <CivicHousingPolicy location={userLocation} />

          <CivicEnvironmentTracker location={userLocation} />

          <CivicPublicMeetings location={userLocation} />

          <CivicGrantFinder location={userLocation} />

          <CivicSafetyAlert location={userLocation} />

          <CivicTransportationTracker location={userLocation} />

          <CivicHealthServices location={userLocation} />

          <CivicJobsBoard location={userLocation} />

          <CivicPollMonitor location={userLocation} />

          <CivicWaterQuality location={userLocation} />

          <CivicPropTracker location={userLocation} />

          <CivicRentControl location={userLocation} />

          <CivicCrimeStats location={userLocation} />

          <CivicElectionCalendar location={userLocation} />

          <CivicLocalBusiness location={userLocation} />

          <CivicSeniorServices location={userLocation} />

          <CivicImmigrantResources location={userLocation} />

          <CivicDisasterPrep location={userLocation} />

          <CivicLegalAid location={userLocation} />

          <CivicChildcareResources location={userLocation} />
            </>
          )}

          {userLocation && (
            <>
          <CivicVeteranBenefits location={userLocation} />

          <CivicFoodAssistance location={userLocation} />

          <CivicEnergyAssistance location={userLocation} />

          <CivicAccessibilityGuide location={userLocation} />

          <CivicParksRecreation location={userLocation} />

          <CivicLibraryServices location={userLocation} />

          <CivicTaxHelper location={userLocation} />

          <CivicBudgetTracker location={userLocation} />

          <CivicPermitTracker location={userLocation} />

          <CivicContractorLookup location={userLocation} />

          <CivicNeighborhoodWatch location={userLocation} />

          <CivicVotingGuide location={userLocation} />

          <CivicInfrastructureMap location={userLocation} />

          <CivicSchoolInfo location={userLocation} />

          <CivicAnimalServices location={userLocation} />

          <CivicRecyclingGuide location={userLocation} />

          <CivicPublicTransit location={userLocation} />

          <CivicJobCenter location={userLocation} />

          <CivicHealthClinics location={userLocation} />

          <CivicHousingAuthority location={userLocation} />

          <CivicCrisisLines location={userLocation} />

          <CivicSmallBusiness location={userLocation} />

          <CivicGrants location={userLocation} />

          <CivicEnvironment location={userLocation} />

          <CivicCommunityEvents location={userLocation} />

          <CivicVolunteer location={userLocation} />

          <CivicYouthPrograms location={userLocation} />

          <CivicSeniorTransportation location={userLocation} />

          <CivicNeighborhoodImprovement location={userLocation} />

          <CivicBudgetSnapshot location={userLocation} />
          <CivicPermitGuide location={userLocation} />
          <CivicTenantRights location={userLocation} />
          <CivicCareerTraining location={userLocation} />
          <CivicMentalHealthResources location={userLocation} />
          <CivicAccessToJustice location={userLocation} />
          <CivicPublicRecords location={userLocation} />
          <CivicDisabilityServices location={userLocation} />
          <CivicLocalElections location={userLocation} />
          <CivicNeighborhoodProfile location={userLocation} />
          <CivicSmallClaims location={userLocation} />
          <CivicOpenData location={userLocation} />
          <CivicCommunityLand location={userLocation} />
          <CivicTaxCredits location={userLocation} />
          <CivicBudgetSimulator location={userLocation} />
          <CivicGreenInitiatives location={userLocation} />
            </>
          )}
          <CivicFlashcards />
          {userLocation && (
            <>
          <CivicHousingMarket location={userLocation} />
          <CivicParentingResources location={userLocation} />
          <CivicHealthInsurance location={userLocation} />
          <CivicLanguageLearning location={userLocation} />
          <CivicCrimePrevention location={userLocation} />
          <CivicAirQuality location={userLocation} />
          <CivicMutualAid location={userLocation} />
          <CivicGovernmentJobs location={userLocation} />
          <CivicFinancialLiteracy location={userLocation} />
          <CivicParksFinder location={userLocation} />
          <CivicSocialBenefits location={userLocation} />
            </>
          )}
          <CivicCivicGoals />
          {userLocation && (
            <>
          <CivicPhoneDirectory location={userLocation} />
          <CivicWaterUtility location={userLocation} />
          <CivicVoterRegistration location={userLocation} />
          <CivicLocalLegislation location={userLocation} />
          <CivicRentAssistance location={userLocation} />
          <CivicImmigrationResources location={userLocation} />
          <CivicBoardsCommissions location={userLocation} />
          <CivicPublicComment location={userLocation} />
          <CivicNonprofitDirectory location={userLocation} />
          <CivicSeniorServicesHub location={userLocation} />
          <CivicSchoolResources location={userLocation} />
          <CivicSubstanceAbuse location={userLocation} />
          <CivicCommunityDevelopment location={userLocation} />
          <CivicFoodSecurity location={userLocation} />
          <CivicClimateAction location={userLocation} />
          <CivicHomelessResources location={userLocation} />
          <CivicCitizenJournalism location={userLocation} />
          <CivicTransportationGuide location={userLocation} />
          <CivicSBAResources location={userLocation} />
          <CivicLibraryResources location={userLocation} />
          <CivicAccessibilityMap location={userLocation} />
          <CivicOpenMeetings location={userLocation} />
          <CivicNeighborhoodGrants location={userLocation} />
          <CivicCivilRights location={userLocation} />
          <CivicPetLicensing location={userLocation} />
          <CivicDomesticViolence location={userLocation} />
          <CivicArtsDirectory location={userLocation} />
          <CivicLanguageServices location={userLocation} />
          <CivicTaxPrepResources location={userLocation} />
          <CivicVeteranServices location={userLocation} />
          <CivicYouthActivities location={userLocation} />
          <CivicWasteRecycling location={userLocation} />
          <CivicHousingInspection location={userLocation} />
          <CivicFireSafety location={userLocation} />
          <CivicCommunityHealth location={userLocation} />
          <CivicEvictionProtection location={userLocation} />
          <CivicElderCare location={userLocation} />
          <CivicCrimeReport location={userLocation} />
          <CivicDigitalLiteracy location={userLocation} />
          <CivicEnvironmentalJustice location={userLocation} />
          <CivicParkingGuide location={userLocation} />
          <CivicJobTraining location={userLocation} />
          <CivicConsumerProtection location={userLocation} />
          <CivicNoiseOrdinance location={userLocation} />
          <CivicFloodInfo location={userLocation} />
          <CivicImmigrantServices location={userLocation} />
          <CivicSmallBizSupport location={userLocation} />
          <CivicMentalHealth location={userLocation} />
          <CivicBroadbandAccess location={userLocation} />
          <CivicExpungement location={userLocation} />
          <CivicRoadRepair location={userLocation} />
          <CivicJuryDuty location={userLocation} />
          <CivicAdultEducation location={userLocation} />
          <CivicChildSupport location={userLocation} />
          <CivicPublicLibrary location={userLocation} />
          <CivicBirthDeath location={userLocation} />
          <CivicLandlordTenant location={userLocation} />
          <CivicNaloxone location={userLocation} />
          <CivicHousingSearch location={userLocation} />
          <CivicGunSafety location={userLocation} />
          <CivicSeniorBenefits location={userLocation} />
          <CivicWaterQualityReport location={userLocation} />
          <CivicSocialSecurity location={userLocation} />
          <CivicFosterCare location={userLocation} />
          <CivicWorkersComp location={userLocation} />
          <CivicFamilyLeave location={userLocation} />
          <CivicMedicaidEnrollment location={userLocation} />
          <CivicFAFSA location={userLocation} />
          <CivicTaxPrepHelp location={userLocation} />
          <CivicClimateResilience location={userLocation} />
          <CivicImmigrationCourt location={userLocation} />
          <CivicPriceTransparency location={userLocation} />
          <CivicFoodInspection location={userLocation} />
          <CivicReentryServices location={userLocation} />
          <CivicLanguageAccess location={userLocation} />
          <CivicGovTransparency location={userLocation} />
          <CivicJuvenileJustice location={userLocation} />
          <CivicPollutionReport location={userLocation} />
          <CivicDisabilityEmployment location={userLocation} />
          <CivicIdentityTheft location={userLocation} />
          <CivicAdvanceDirective location={userLocation} />
          <CivicBenefitAppeals location={userLocation} />
          <CivicGigWorkerRights location={userLocation} />
          <CivicConsumerDebt location={userLocation} />
          <CivicPublicSafety location={userLocation} />
          <CivicCourtsGuide location={userLocation} />
          <CivicTransitAccess location={userLocation} />
          <CivicSeniorHousing location={userLocation} />
          <CivicDigitalAccess location={userLocation} />
          <CivicHousingVoucher location={userLocation} />
          <CivicUnemploymentInsurance location={userLocation} />
          <CivicPrescriptionDrugs location={userLocation} />
          <CivicCriminalRecord location={userLocation} />
          <CivicPrisonVisitation location={userLocation} />
          <CivicMentalHealthCourt location={userLocation} />
          <CivicDisasterRelief location={userLocation} />
          <CivicBusinessLicense location={userLocation} />
          <CivicCivicTech location={userLocation} />
          <CivicNaturalization location={userLocation} />
          <CivicRuralAid location={userLocation} />
          <CivicHeatRelief location={userLocation} />
          <CivicWageTheft location={userLocation} />
          <CivicMortgage location={userLocation} />
          <CivicPublicHealth location={userLocation} />
          <CivicStudentLoan location={userLocation} />
          <CivicBankruptcy location={userLocation} />
          <CivicCommunityGarden location={userLocation} />
          <CivicIndigenous location={userLocation} />
          <CivicPrivacy location={userLocation} />
          <CivicCaregiver location={userLocation} />
          <CivicRefugee location={userLocation} />
          <CivicUnhoused location={userLocation} />
          <CivicTrafficking location={userLocation} />
          <CivicSpecialEd location={userLocation} />
          <CivicNonprofit location={userLocation} />
          <CivicOccupationalLicense location={userLocation} />
          <CivicOpenRecords location={userLocation} />
          <CivicAdoption location={userLocation} />
          <CivicCustody location={userLocation} />
          <CivicZoning location={userLocation} />
          <CivicBicycleRights location={userLocation} />
          <CivicCodeEnforcement location={userLocation} />
          <CivicPedestrianRights location={userLocation} />
          <CivicCriminalJusticeReform location={userLocation} />
          <CivicPublicDefender location={userLocation} />
          <CivicScamPrevention location={userLocation} />
          <CivicWorkplaceSafety location={userLocation} />
          <CivicHateCrime location={userLocation} />
          <CivicPoliceAccountability location={userLocation} />
          <CivicMinimumWage location={userLocation} />
          <CivicUnionRights location={userLocation} />
          <CivicFreelancerRights location={userLocation} />
          <CivicMedicareHelp location={userLocation} />
          <CivicForeclosurePrevention location={userLocation} />
          <CivicMilitarySCRA location={userLocation} />
          <CivicOpenMeetingLaw location={userLocation} />
          <CivicNaturalization location={userLocation} />
          <CivicBailProcess location={userLocation} />
          <CivicParoleProbation location={userLocation} />
          <CivicSecurityDeposit location={userLocation} />
          <CivicFirstAmendment location={userLocation} />
          <CivicCollegeRights location={userLocation} />
          <CivicDataPrivacy location={userLocation} />
          <CivicBallotInitiative location={userLocation} />
          <CivicGerrymandering location={userLocation} />
          <CivicCampaignFinance location={userLocation} />
          <CivicLeadExposure location={userLocation} />
          <CivicWildfirePrep location={userLocation} />
          <CivicTermLimits location={userLocation} />
          <CivicHurricanePrep location={userLocation} />
          <CivicEarthquakePrep location={userLocation} />
          <CivicLGBTQRights location={userLocation} />
          <CivicCreditRights location={userLocation} />
          <CivicUrbanPlanning location={userLocation} />
          <CivicProSeLitigation location={userLocation} />
          <CivicFoodBankFinder location={userLocation} />
          <CivicRecordSealing location={userLocation} />
          <CivicBikeRights location={userLocation} />
          <CivicAnimalRights location={userLocation} />
          <CivicGovAuditRights location={userLocation} />
          <CivicWhistleblower location={userLocation} />
          <CivicCannabisLaws location={userLocation} />
          <CivicSpecialEdRights location={userLocation} />
          <CivicCoastalAccess location={userLocation} />
          <CivicLaborOrganizing location={userLocation} />
          <CivicHuntingFishing location={userLocation} />
          <CivicFirearmRights location={userLocation} />
          <CivicApprenticeships location={userLocation} />
          <CivicMediationADR location={userLocation} />
          <CivicEminentDomain location={userLocation} />
          <CivicProbateEstate location={userLocation} />
          <CivicDeathRecords location={userLocation} />
          <CivicTaxAppeal location={userLocation} />
          <CivicPaydayLoans location={userLocation} />
          <CivicSolarEnergy location={userLocation} />
          <CivicMuniBonds location={userLocation} />
          <CivicWildlifeConservation location={userLocation} />
          <CivicVaccinePolicy location={userLocation} />
          <CivicSurveillanceRights location={userLocation} />
          <CivicPetitionRights location={userLocation} />
          <CivicBorderRights location={userLocation} />
          <CivicDMVRights location={userLocation} />
          <CivicLobbyingEthics location={userLocation} />
          <CivicNonprofitRights location={userLocation} />
          <CivicHOARights location={userLocation} />
          <CivicCybersecurity location={userLocation} />
          <CivicInternRights location={userLocation} />
          <CivicHousingDiscrimination location={userLocation} />
          <CivicGunViolencePrevention location={userLocation} />
          <CivicPestControl location={userLocation} />
          <CivicPrisonerRights location={userLocation} />
          <CivicSelectiveService location={userLocation} />
          <CivicPublicComments location={userLocation} />
          <CivicCryptoRights location={userLocation} />
          <CivicLemonLaw location={userLocation} />
          <CivicSmokingOrdinances location={userLocation} />
          <CivicArbitration location={userLocation} />
          <CivicHospitalBilling location={userLocation} />
          <CivicTolls location={userLocation} />
          <CivicGrandparentsRights location={userLocation} />
          <CivicRestorativeJustice location={userLocation} />
          <CivicTenantOrganizing location={userLocation} />
          <CivicKinshipCare location={userLocation} />
          <CivicAirlineRights location={userLocation} />
          <CivicGovernmentContracts location={userLocation} />
          <CivicWorkerCooperatives location={userLocation} />
          <CivicTrafficViolations location={userLocation} />
          <CivicRealEstateScams location={userLocation} />
          <CivicDeedRestrictions location={userLocation} />
          <CivicMedicalDebt location={userLocation} />
          <CivicParentRights location={userLocation} />
          <CivicCreditReport location={userLocation} />
          <CivicBailSystem location={userLocation} />
          <CivicDebtCollection location={userLocation} />
          <CivicRideshare location={userLocation} />
          <CivicAntiSLAPP location={userLocation} />
          <CivicSocialMediaRights location={userLocation} />
          <CivicSportsBetting location={userLocation} />
          <CivicTravelRights location={userLocation} />
          <CivicAutoRepair location={userLocation} />
          <CivicWorkplacePrivacy location={userLocation} />
          <CivicTradeLaw location={userLocation} />
          <CivicDeafRights location={userLocation} />
          <CivicAgeDiscrimination location={userLocation} />
          <CivicPatentRights location={userLocation} />
          <CivicStudentDebt location={userLocation} />
          <CivicCopyrightBasics location={userLocation} />
          <CivicReligiousLiberty location={userLocation} />
          <CivicHazardousWaste location={userLocation} />
          <CivicPensionRights location={userLocation} />
          <CivicFarmWorkerRights location={userLocation} />
          <CivicServiceAnimals location={userLocation} />
          <CivicPressRights location={userLocation} />
          <CivicZeroWaste location={userLocation} />
          <CivicShortTermRental location={userLocation} />
          <CivicMobileHome location={userLocation} />
          <CivicHousingCoop location={userLocation} />
          <CivicCouncilMeetings location={userLocation} />
          <CivicPropertyTax location={userLocation} />
          <CivicUtilityHelp location={userLocation} />
          <CivicChildcareResources location={userLocation} />
            </>
          )}

          <CivicBillOfRights />
          <CivicRightsGuide />
          <CivicEmergencyContacts />
          <CivicChecklistWidget />
          <CivicCivicNotes />
          <CivicGoalSetter />
          <CivicVoterReminder />
          <CivicPetitionTracker />
          <CivicPolicyExplainer />
          <CivicCandidateCompare />
          <CivicWritingAssistant />
          <CivicQuiz />
          <CivicMediaLiteracy />
          <CivicMeetingFinder />
          <CivicLocalNewsMap />
          <CivicParticipationMap />
          <CivicPowerRanking />
          <CivicStatsBanner />
          <CivicNewsletterSignup />
          <CivicAmendmentTracker />
          <CivicBookmarks />
          <CivicCivicQuiz />
          <CivicContactDirectory />
          <CivicGovAgencyGuide />
          <CivicLegislatorSearch />
          <CivicPartyFinder />
          <CivicResourceLibrary />
          <CivicVotingGuideStatic />

          <CivicSocialShare />
        </div>
      </main>
    </div>
  )
}
