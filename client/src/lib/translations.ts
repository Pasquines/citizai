export const translations = {
  en: {
    // Header
    citizai: "Citizai",
    senate: "Senate",
    house: "House",
    notifications: "Notifications",
    markAllRead: "Mark all read",
    noNotifications: "No notifications",
    settings: "Settings",
    signOut: "Sign Out",
    
    // Civic Toolbox
    civicActionCenter: "Civic Action Center",
    iNeedHelpWith: "I need help with...",
    gettingHelp: "Getting help...",
    findOfficials: "Find Officials",
    yourRepresentatives: "Your representatives",
    checkVoterStatus: "Check Voter Status",
    verifyRegistration: "Verify registration",
    takePosition: "Take Position",
    shareYourStance: "Share your stance",
    reportIssue: "Report Issue",
    getHelpReporting: "Get help reporting",
    
    // Feed Tabs
    forYou: "For You",
    discover: "Discover",
    summarize: "Summarize",
    readLater: "Read Later",
    follow: "Follow",
    following: "Following",
    addToCalendar: "Add to Calendar",
    
    // Preferences Modal
    updatePreferences: "Update Preferences",
    language: "Language",
    english: "English",
    spanish: "Spanish",
    location: "Location",
    locationPlaceholder: "e.g., San Juan, Puerto Rico",
    interests: "Interests",
    sources: "News Sources",
    notificationSettings: "Notification Settings",
    emailNotifications: "Email Notifications",
    pushNotifications: "Push Notifications",
    savePreferences: "Save Preferences",
  },
  es: {
    // Header
    citizai: "Citizai",
    senate: "Senado",
    house: "Cámara",
    notifications: "Notificaciones",
    markAllRead: "Marcar todo como leído",
    noNotifications: "Sin notificaciones",
    settings: "Configuración",
    signOut: "Cerrar Sesión",
    
    // Civic Toolbox
    civicActionCenter: "Centro de Acción Cívica",
    iNeedHelpWith: "Necesito ayuda con...",
    gettingHelp: "Obteniendo ayuda...",
    findOfficials: "Buscar Funcionarios",
    yourRepresentatives: "Tus representantes",
    checkVoterStatus: "Verificar Estado de Votante",
    verifyRegistration: "Verificar registro",
    takePosition: "Tomar Posición",
    shareYourStance: "Comparte tu opinión",
    reportIssue: "Reportar Problema",
    getHelpReporting: "Ayuda para reportar",
    
    // Feed Tabs
    forYou: "Para Ti",
    discover: "Descubrir",
    summarize: "Resumir",
    readLater: "Leer Después",
    follow: "Seguir",
    following: "Siguiendo",
    addToCalendar: "Añadir al Calendario",
    
    // Preferences Modal
    updatePreferences: "Actualizar Preferencias",
    language: "Idioma",
    english: "Inglés",
    spanish: "Español",
    location: "Ubicación",
    locationPlaceholder: "ej., San Juan, Puerto Rico",
    interests: "Intereses",
    sources: "Fuentes de Noticias",
    notificationSettings: "Configuración de Notificaciones",
    emailNotifications: "Notificaciones por Email",
    pushNotifications: "Notificaciones Push",
    savePreferences: "Guardar Preferencias",
  }
}

export type Language = keyof typeof translations
export type TranslationKey = keyof typeof translations.en

export function t(key: TranslationKey, lang: Language = 'en'): string {
  return translations[lang]?.[key] || translations.en[key] || key
}
