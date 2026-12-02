// Power outage guide for the US territories. Every line comes from the utility's
// own pages (or, for ASPA, news reports quoting ASPA, because its site could not
// be read). Nothing here is generated. Re-check the sources before editing.

export const POWER_GUIDE_CHECKED = "2026-12-01"

export type Copy = { en: string; es: string }
export type Channel = Copy & { href?: string }
export type Source = { title: string; url: string }

export interface OutageGuide {
  id: "pr" | "vi" | "gu" | "mp" | "as"
  place: Copy
  /** Matched against the reader's saved location: names ignore case, postal codes don't. */
  match: RegExp[]
  utility: string
  site: string
  report: Channel[]
  include: Copy[]
  status: Channel[]
  expect: Copy[]
  safety: Copy[]
  sources: Source[]
  note?: Copy
}

export const outageGuides: OutageGuide[] = [
  {
    id: "pr",
    place: { en: "Puerto Rico", es: "Puerto Rico" },
    match: [/puerto rico/i, /\bPR\b/],
    utility: "LUMA Energy",
    site: "https://lumapr.com",
    report: [
      { en: "Call 1-844-888-5862 (LUMA) and choose option 1.", es: "Llama al 1-844-888-5862 (LUMA) y escoge la opción 1.", href: "tel:+18448885862" },
      { en: "Use Mi LUMA on the web or in the app. Register your account first, then sign in.", es: "Usa Mi LUMA en la web o en la aplicación. Primero registra tu cuenta y luego entra.", href: "https://miluma.lumapr.com" },
    ],
    include: [
      { en: "Outages, voltage fluctuations and brownouts (“bajones”).", es: "Averías, fluctuaciones de voltaje y bajones." },
      { en: "Downed lines, and poles or transformers that are smoking or sparking.", es: "Líneas caídas y postes o transformadores que echan humo o chispas." },
    ],
    status: [
      { en: "Outage status in Mi LUMA", es: "Estatus de averías en Mi LUMA", href: "https://miluma.lumapr.com/outages/status" },
      { en: "Outage map in Mi LUMA", es: "Mapa de averías en Mi LUMA", href: "https://miluma.lumapr.com/view-outage-map" },
      { en: "Service updates: outages affecting more than 500 customers", es: "Actualizaciones de los servicios: interrupciones que afectan a más de 500 clientes", href: "https://lumapr.com/averias-mas-relevantes/" },
    ],
    expect: [
      { en: "LUMA's service updates page lists larger outages with an estimated restoration time and the estimated number of customers affected.", es: "La página de actualizaciones de LUMA muestra las interrupciones grandes con un tiempo estimado de restauración y un estimado de clientes afectados." },
    ],
    safety: [
      { en: "Assume every line is energized. Stay at least 10 feet away and call LUMA right away.", es: "Asume que toda línea está energizada. Mantente a por lo menos 10 pies y llama a LUMA de inmediato." },
      { en: "A smoking or sparking pole or transformer can start a fire. Stay away and call.", es: "Un poste o transformador que echa humo o chispas puede causar un incendio. Aléjate y llama." },
    ],
    sources: [
      { title: "LUMA: How can I report an outage, a voltage fluctuation or brownout?", url: "https://lumapr.com/faq/how-can-i-report-an-outage-a-voltage-fluctuation-or-brownout/?lang=en" },
      { title: "LUMA: Preguntas frecuentes", url: "https://lumapr.com/preguntas-frecuentes/" },
      { title: "LUMA: Actualizaciones de los servicios", url: "https://lumapr.com/averias-mas-relevantes/" },
    ],
  },
  {
    id: "vi",
    place: { en: "US Virgin Islands", es: "Islas Vírgenes de EE. UU." },
    match: [/virgin islands|\bst\.? (thomas|croix|john)\b/i, /\b(USVI|VI)\b/],
    utility: "Virgin Islands Water and Power Authority (WAPA)",
    site: "https://www.viwapa.vi",
    report: [
      { en: "Call (340) 773-2250, option 4.", es: "Llama al (340) 773-2250, opción 4.", href: "tel:+13407732250" },
      { en: "Call (340) 774-3552, option 4.", es: "Llama al (340) 774-3552, opción 4.", href: "tel:+13407743552" },
      { en: "Use WAPA's online “Report Outage or Problem” form.", es: "Usa el formulario en línea de WAPA “Report Outage or Problem”.", href: "https://www.viwapa.vi/customer-service/report-outage-or-problem" },
      { en: "Email Customer.Service@viwapa.vi.", es: "Escribe a Customer.Service@viwapa.vi.", href: "mailto:Customer.Service@viwapa.vi" },
    ],
    include: [
      { en: "The location, and the pole number when there is one.", es: "El lugar y, si lo hay, el número del poste." },
      { en: "The online form requires your name or account number, phone and email.", es: "El formulario en línea pide tu nombre o número de cuenta, teléfono y correo electrónico." },
      { en: "Downed power lines: report them right away.", es: "Líneas eléctricas caídas: repórtalas de inmediato." },
    ],
    status: [
      { en: "WAPA outage map", es: "Mapa de averías de WAPA", href: "http://outageviewer.viwapa.vi:7575/" },
    ],
    expect: [
      { en: "After storms, WAPA has asked customers to report isolated outages so crews can be sent to them.", es: "Después de tormentas, WAPA ha pedido a los clientes reportar las averías aisladas para enviar brigadas." },
      { en: "After Hurricane Erin in 2025, crews repaired a critical transmission line first and then moved to isolated outages.", es: "Tras el huracán Erin en 2025, las brigadas repararon primero una línea de transmisión crítica y luego pasaron a las averías aisladas." },
    ],
    safety: [
      { en: "Stay clear of downed power lines.", es: "Mantente lejos de las líneas eléctricas caídas." },
    ],
    sources: [
      { title: "WAPA: Contact WAPA", url: "https://www.viwapa.vi/customer-service/contact-us" },
      { title: "WAPA: Report Outage or Problem", url: "https://www.viwapa.vi/customer-service/report-outage-or-problem" },
      { title: "WAPA: Isolated Outages Need to be Reported to Customer Service (Aug. 19, 2024)", url: "https://www.viwapa.vi/news-information/press-releases/press-release-details/2024/08/19/wapa-updates-isolated-outages-need-to-be-reported-to-customer-service" },
      { title: "WAPA: Update on Power Restoration Following Hurricane Erin (Aug. 17, 2025)", url: "https://www.viwapa.vi/news-information/press-releases/press-release-details/2025/08/18/wapa-provides-update-on-power-restoration-following-the-passing-of-hurricane-erin" },
    ],
  },
  {
    id: "gu",
    place: { en: "Guam", es: "Guam" },
    match: [/\bguam\b/i, /\bGU\b/],
    utility: "Guam Power Authority (GPA)",
    site: "https://www.guampowerauthority.com",
    report: [
      { en: "Text OUT to 1-855-252-9998. Your mobile number must be linked to your GPA account.", es: "Envía OUT por texto al 1-855-252-9998. Tu número de celular debe estar vinculado a tu cuenta de GPA.", href: "sms:+18552529998" },
      { en: "Call GPA's 24-hour Trouble Dispatch: (671) 475-1472, 475-1473 or 475-1474.", es: "Llama al despacho de averías de GPA, 24 horas: (671) 475-1472, 475-1473 o 475-1474.", href: "tel:+16714751472" },
      { en: "Send a direct message to GPA's Facebook page.", es: "Envía un mensaje directo a la página de Facebook de GPA." },
    ],
    include: [
      { en: "The exact location or address, your contact information and the condition of the location.", es: "El lugar o la dirección exacta, tu información de contacto y la condición del lugar." },
      { en: "Downed or sparking lines, damaged poles and blown transformers.", es: "Líneas caídas o con chispas, postes dañados y transformadores quemados." },
      { en: "Fluctuations, brownouts, or very bright, dim or flickering lights: turn off your main breaker and call Trouble Dispatch.", es: "Fluctuaciones, bajones o luces muy brillantes, tenues o parpadeantes: apaga el interruptor principal y llama al despacho de averías." },
    ],
    status: [
      { en: "Text STATUS to 1-855-252-9998", es: "Envía STATUS por texto al 1-855-252-9998", href: "sms:+18552529998" },
      { en: "GPA outages on Guam Alerts", es: "Averías de GPA en Guam Alerts", href: "https://web.guamalerts.com/notification/gpa" },
      { en: "GPA Power Alerts", es: "Power Alerts de GPA", href: "https://www.guampowerauthority.com/power-alerts" },
    ],
    expect: [
      { en: "If your address is in a known or predicted outage area, GPA sends you texts automatically.", es: "Si tu dirección está en un área con una avería conocida o prevista, GPA te envía textos automáticamente." },
      { en: "Restoration times are estimates and can be longer or shorter. You don't need to report again just because the estimate passed.", es: "Los tiempos de restauración son estimados y pueden ser más largos o más cortos. No tienes que reportar otra vez solo porque pasó el estimado." },
      { en: "If GPA says your power is restored but it isn't, text OUT again or call Trouble Dispatch.", es: "Si GPA dice que se restauró tu servicio pero no tienes luz, envía OUT otra vez o llama al despacho de averías." },
      { en: "After typhoons, GPA's priorities include hospitals, critical water wells and wastewater facilities, plus communications, schools and shelters, public safety and health, and ports of entry.", es: "Después de tifones, las prioridades de GPA incluyen hospitales, pozos de agua y plantas de aguas residuales críticos, además de comunicaciones, escuelas y refugios, seguridad y salud pública, y puertos de entrada." },
      { en: "GPA asks people not to call Trouble Dispatch just to ask about restoration. Updates go on its website, news media and social media.", es: "GPA pide no llamar al despacho de averías solo para preguntar por la restauración. Publica actualizaciones en su web, en los medios y en redes sociales." },
    ],
    safety: [
      { en: "Stay away from downed lines and equipment. They may still be energized.", es: "Mantente lejos de líneas y equipos caídos. Pueden estar energizados." },
    ],
    sources: [
      { title: "GPA: Power Alerts", url: "https://www.guampowerauthority.com/power-alerts" },
      { title: "GPA: Contact us", url: "https://www.guampowerauthority.com/contact-us" },
      { title: "GPA: Post-typhoon restoration process (Oct. 9, 2023)", url: "https://guampowerauthority.com/bulletin/sites/default/files/004_gpa_psa_-_post-typhoon_restoration_process_20231009_final.pdf" },
      { title: "GPA: Report power-related issues (Oct. 10, 2023)", url: "https://guampowerauthority.com/bulletin/sites/default/files/gpa_psa_-report_power_related_issues_during_the_passage_of_typhoon_bolaven_20231010_1.pdf" },
    ],
  },
  {
    id: "mp",
    place: { en: "Northern Mariana Islands", es: "Islas Marianas del Norte" },
    match: [/mariana|\b(saipan|tinian|rota)\b/i, /\b(CNMI|MP)\b/],
    utility: "Commonwealth Utilities Corporation (CUC)",
    site: "https://cucgov.org",
    report: [
      { en: "Report utility damage and fallen or damaged wires: (670) 664-4282 (4CUC).", es: "Reporta daños y cables caídos o dañados: (670) 664-4282 (4CUC).", href: "tel:+16706644282" },
      { en: "Tinian customer center: (670) 433-9265.", es: "Centro de servicio en Tinian: (670) 433-9265.", href: "tel:+16704339265" },
      { en: "Rota customer center: (670) 532-9411.", es: "Centro de servicio en Rota: (670) 532-9411.", href: "tel:+16705329411" },
    ],
    include: [
      { en: "Fallen, dangling or damaged wires.", es: "Cables caídos, colgando o dañados." },
    ],
    status: [
      { en: "Outage advisories and updates: CUC hotline (670) 236-4333", es: "Avisos y actualizaciones de averías: línea de CUC (670) 236-4333", href: "tel:+16702364333" },
      { en: "CUC public advisories", es: "Avisos públicos de CUC", href: "https://cucgov.org" },
    ],
    expect: [],
    safety: [
      { en: "Stay at least 50 feet from a line on the ground or on a vehicle.", es: "Mantente a por lo menos 50 pies de una línea en el suelo o sobre un vehículo." },
      { en: "If a line falls on your vehicle while you're inside, stay inside and don't open the door.", es: "Si una línea cae sobre tu vehículo contigo adentro, quédate adentro y no abras la puerta." },
      { en: "Never use a generator inside your home or garage, even with the doors and windows open.", es: "Nunca uses un generador dentro de tu casa o garaje, aunque las puertas y ventanas estén abiertas." },
    ],
    sources: [
      { title: "CUC: Typhoon & Safety", url: "https://cucgov.org/typhoon-safety/" },
      { title: "CUC: Typhoon preparedness and safety tips (PDF)", url: "https://cucgov.org/wp-content/uploads/2021/02/CUC-TYPHOON-PREPAREDNESS-SAFETY-TIPS.FOR-WEBSITE.2021.FINAL_.pdf" },
    ],
  },
  {
    id: "as",
    place: { en: "American Samoa", es: "Samoa Americana" },
    match: [/american samoa|pago pago|tutuila/i, /\bAS\b/],
    utility: "American Samoa Power Authority (ASPA)",
    site: "https://www.aspower.com",
    report: [
      { en: "Call ASPA's 24/7 call center: 699-1234.", es: "Llama al centro de llamadas de ASPA, 24/7: 699-1234.", href: "tel:+16846991234" },
    ],
    include: [
      { en: "Electric problems.", es: "Problemas eléctricos." },
    ],
    status: [],
    expect: [],
    safety: [],
    sources: [
      { title: "Samoa News: ASPA clarifies Fagamalo water system shutdown notice (May 11, 2026)", url: "https://www.samoanews.com/local-news/aspa-clarifies-fagamalo-water-system-shutdown-notice" },
      { title: "Samoa News: ASPA power and water update after last week's storms (Feb. 27, 2020)", url: "https://www.samoanews.com/local-news/aspa-power-and-water-update-after-last-weeks-storms" },
    ],
    note: {
      en: "ASPA's website couldn't be read when this was checked, so this number comes from news reports quoting ASPA.",
      es: "No se pudo leer el sitio de ASPA al verificar esto, así que este número viene de noticias que citan a ASPA.",
    },
  },
]

/** The guide for the reader's saved location, if it's in a territory. */
export function outageGuideFor(location?: string | null): OutageGuide | undefined {
  if (!location) return undefined
  return outageGuides.find(guide => guide.match.some(pattern => pattern.test(location)))
}
