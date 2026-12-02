// National helplines. Every number was read on the official page linked in
// `source` on the date below. Nothing here is generated.

export const HELPLINES_CHECKED = "2026-12-02"

type Copy = { en: string; es: string }
export type Contact = Copy & { href: string }

export interface Helpline {
  id: string
  group: "crisis" | "services" | "congress"
  name: Copy
  what: Copy
  contacts: Contact[]
  sources: string[]
}

export const helplines: Helpline[] = [
  {
    id: "988",
    group: "crisis",
    name: { en: "988 Suicide & Crisis Lifeline", es: "Línea 988 de Prevención del Suicidio y Crisis" },
    what: { en: "Talk to a counselor, 24/7. Text and chat are also available in Spanish.", es: "Habla con un consejero, 24/7. También hay texto y chat en español." },
    contacts: [
      { en: "Call 988", es: "Llama al 988", href: "tel:988" },
      { en: "Text 988", es: "Textea al 988", href: "sms:988" },
    ],
    sources: ["https://988lifeline.org/es/inicio/"],
  },
  {
    id: "veterans",
    group: "crisis",
    name: { en: "Veterans Crisis Line", es: "Línea de Crisis para Veteranos" },
    what: { en: "Dial 988, then press 1.", es: "Marca 988 y luego oprime 1." },
    contacts: [
      { en: "Call 988, press 1", es: "Llama al 988, oprime 1", href: "tel:988" },
      { en: "Text 838255", es: "Textea al 838255", href: "sms:838255" },
    ],
    sources: ["https://www.veteranscrisisline.net"],
  },
  {
    id: "dv",
    group: "crisis",
    name: { en: "National Domestic Violence Hotline", es: "Línea Nacional sobre la Violencia Doméstica" },
    what: { en: "Support for people affected by domestic violence.", es: "Apoyo para personas afectadas por la violencia doméstica." },
    contacts: [
      { en: "Call 1-800-799-7233", es: "Llama al 1-800-799-7233", href: "tel:+18007997233" },
      { en: "Text START to 88788", es: "Textea START al 88788", href: "sms:88788" },
    ],
    sources: ["https://www.thehotline.org"],
  },
  {
    id: "trafficking",
    group: "crisis",
    name: { en: "National Human Trafficking Hotline", es: "Línea Nacional contra la Trata de Personas" },
    what: { en: "Confidential, 24/7. TTY: 711.", es: "Confidencial, 24/7. TTY: 711." },
    contacts: [
      { en: "Call 1-888-373-7888", es: "Llama al 1-888-373-7888", href: "tel:+18883737888" },
      { en: "Text 233733", es: "Textea al 233733", href: "sms:233733" },
    ],
    sources: ["https://humantraffickinghotline.org/en"],
  },
  {
    id: "211",
    group: "crisis",
    name: { en: "211", es: "211" },
    what: { en: "Help with essential community services. Every call is confidential.", es: "Ayuda con servicios comunitarios esenciales. Toda llamada es confidencial." },
    contacts: [{ en: "Call 211", es: "Llama al 211", href: "tel:211" }],
    sources: ["https://www.211.org"],
  },
  {
    id: "fema",
    group: "services",
    name: { en: "FEMA Helpline", es: "Línea de ayuda de FEMA" },
    what: { en: "Apply for disaster assistance or check your application status.", es: "Solicita asistencia por desastre o verifica el estatus de tu solicitud." },
    contacts: [{ en: "Call 1-800-621-3362", es: "Llama al 1-800-621-3362", href: "tel:+18006213362" }],
    sources: ["https://www.fema.gov/node/how-do-i-apply-fema-disaster-assistance"],
  },
  {
    id: "ssa",
    group: "services",
    name: { en: "Social Security", es: "Seguro Social" },
    what: { en: "Weekdays, 8 a.m. to 7 p.m. local time. TTY: 1-800-325-0778.", es: "Lunes a viernes, de 8 a.m. a 7 p.m., hora local. TTY: 1-800-325-0778." },
    contacts: [{ en: "Call 1-800-772-1213", es: "Llama al 1-800-772-1213", href: "tel:+18007721213" }],
    sources: ["https://www.ssa.gov/agency/contact/phone.html"],
  },
  {
    id: "medicare",
    group: "services",
    name: { en: "Medicare", es: "Medicare" },
    what: { en: "1-800-MEDICARE. TTY: 1-877-486-2048.", es: "1-800-MEDICARE. TTY: 1-877-486-2048." },
    contacts: [{ en: "Call 1-800-633-4227", es: "Llama al 1-800-633-4227", href: "tel:+18006334227" }],
    sources: ["https://www.medicare.gov/providers-services/claims-appeals-complaints/complaints"],
  },
  {
    id: "irs",
    group: "services",
    name: { en: "IRS (individuals)", es: "IRS (individuos)" },
    what: { en: "7 a.m. to 7 p.m. local time. Spanish at the same number; other languages: 833-553-9895.", es: "De 7 a.m. a 7 p.m., hora local. Español en el mismo número; otros idiomas: 833-553-9895." },
    contacts: [{ en: "Call 800-829-1040", es: "Llama al 800-829-1040", href: "tel:+18008291040" }],
    sources: ["https://www.irs.gov/help/let-us-help-you"],
  },
  {
    id: "va",
    group: "services",
    name: { en: "Veterans Affairs", es: "Asuntos de Veteranos" },
    what: { en: "Veterans health, benefits and national cemeteries questions.", es: "Preguntas sobre salud, beneficios y cementerios nacionales para veteranos." },
    contacts: [{ en: "Call 1-800-827-1000", es: "Llama al 1-800-827-1000", href: "tel:+18008271000" }],
    sources: ["https://www.va.gov/opa/contact.asp"],
  },
  {
    id: "uscis",
    group: "services",
    name: { en: "USCIS Contact Center", es: "Centro de Contacto de USCIS" },
    what: { en: "Live help weekdays, 8 a.m. to 8 p.m. Eastern; automated help 24 hours in English or Spanish. TTY: 800-767-1833.", es: "Ayuda en vivo de lunes a viernes, de 8 a.m. a 8 p.m. (hora del Este); ayuda automatizada 24 horas en inglés o español. TTY: 800-767-1833." },
    contacts: [{ en: "Call 800-375-5283", es: "Llama al 800-375-5283", href: "tel:+18003755283" }],
    sources: ["https://www.uscis.gov/contactcenter"],
  },
  {
    id: "cfpb",
    group: "services",
    name: { en: "Consumer Financial Protection Bureau", es: "Oficina para la Protección Financiera del Consumidor" },
    what: { en: "Complaints about a financial product or service.", es: "Quejas sobre un producto o servicio financiero." },
    contacts: [{ en: "Call (855) 411-2372", es: "Llama al (855) 411-2372", href: "tel:+18554112372" }],
    sources: ["https://www.consumerfinance.gov/complaint/"],
  },
  {
    id: "usagov",
    group: "services",
    name: { en: "USAGov Contact Center", es: "Centro de Contacto de USAGov" },
    what: { en: "Questions about federal government services.", es: "Preguntas sobre servicios del gobierno federal." },
    contacts: [{ en: "Call 1-844-872-4681 (1-844-USAGOV1)", es: "Llama al 1-844-872-4681 (1-844-USAGOV1)", href: "tel:+18448724681" }],
    sources: ["https://www.usa.gov/contact-center"],
  },
  {
    id: "capitol",
    group: "congress",
    name: { en: "US Capitol switchboard", es: "Centralita del Capitolio" },
    what: { en: "An operator connects you to the Senate or House office you ask for.", es: "Una operadora te conecta con la oficina del Senado o la Cámara que pidas." },
    contacts: [{ en: "Call (202) 224-3121", es: "Llama al (202) 224-3121", href: "tel:+12022243121" }],
    sources: ["https://www.senate.gov/general/contacting.htm", "https://www.house.gov/representatives/find-your-representative"],
  },
]
