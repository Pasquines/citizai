// Citizai's privacy policy and terms of use. The English text is copied word for
// word from the approved draft ("Citizai privacy policy and terms of use",
// Dec. 2, 2026, rev. 24); the Spanish text translates it. Change the wording there first.
// Inline links use [text](url); context@pasquines.us becomes a mail link.

/** The date both pages take effect. Change it here when they're published. */
export const LEGAL_EFFECTIVE_DATE = "2026-12-01"

export type LegalBlock =
  | { h: string }
  | { p: string }
  | { ul: string[] }
  | { table: { head: [string, string, string]; rows: Array<[string, string, string]> } }

export type LegalDoc = { title: string; blocks: LegalBlock[] }
export type LegalKind = "privacy" | "terms"

const SECURITY = "https://github.com/Pasquines/citizai/blob/main/SECURITY.md"
const LICENSE = "https://github.com/Pasquines/citizai/blob/main/LICENSE"

export const LEGAL: Record<LegalKind, { en: LegalDoc; es: LegalDoc }> = {
  privacy: {
    en: {
      title: "Privacy policy",
      blocks: [
        { p: "Citizai is a free, open-source civic information tool made by Pasquines and Opsin. This policy explains what Citizai collects, why, and what you control. It applies to citiz.ai and the Citizai app." },
        { h: "Our commitments" },
        { ul: [
          "No ads, and no ad networks.",
          "We never sell, rent or trade your information.",
          "No behavioral tracking and no third-party analytics.",
          "AI runs only when you ask for it. Reading your feed doesn't use AI.",
          "You can use Citizai without an account. An account only adds personalization.",
        ] },
        { h: "What we collect" },
        { p: "When you create an account, our sign-in provider, Clerk, handles your login. We keep your name, email address and profile picture." },
        { p: "What you choose to tell us, to personalize Citizai:" },
        { ul: [
          "Your town or territory, ZIP code and, if you add it, your street address (used only to find your districts and representatives)",
          "Interests, issues you follow, news sources, feeds you add, and how you want your feed ordered",
          "Language, notification and motion settings",
          "An optional \"about me\" note, and which AI assistant you prefer",
        ] },
        { p: "Optional profile details you can add or skip: occupation, party affiliation, voter registration status and its expiration date, and driver's license expiration date. You decide whether to share them. If you do, Citizai uses them to tailor its guidance and AI answers to you. Citizai works fully without them." },
        { p: "What you create in Citizai: saved stories and their tags, positions you record on issues, issue reports, calendars you import, events you add, and your notifications. Events you add are private unless you choose to share them." },
        { p: "Some tools keep their data only in your browser and never send it to us: civic notes, goals, checklists, watched bills, voter reminders and dismissed alerts. Clearing your browser's site data deletes them." },
        { p: "If you send feedback, we keep your message, the page you sent it from, whether you were signed in and, if you add one, your email address for a reply. Feedback isn't linked to your account." },
        { h: "How we use it" },
        { ul: [
          "To show news, meetings, bills and deadlines for where you live and what you follow",
          "To find your districts and representatives",
          "To send the notifications you turn on",
          "To run the AI features you request",
        ] },
        { p: "We don't use your information to build advertising profiles, and we don't combine it with data from other companies. To see what's working, our team looks at totals only, such as how many readers use each feature or language; no individual reader's use is recorded." },
        { h: "AI features" },
        { p: "When you ask for an AI feature, such as a summary, a translation or \"How does this impact me?\", Citizai sends the request to Google Gemini. For personalized answers, it may include your location, language, interests and sources, your \"about me\" note, and any optional profile details you've chosen to share. Results that don't depend on personal details are saved and reused for others who ask the same thing. If you choose ChatGPT, Claude or Perplexity as your assistant, Citizai opens that service instead, and its own privacy policy applies." },
        { h: "Services we rely on" },
        { table: {
          head: ["Service", "What it does", "What it receives"],
          rows: [
            ["[Clerk](https://clerk.com)", "Sign-in", "Your login details"],
            ["[Google Gemini](https://ai.google.dev)", "AI features you request", "The request and the profile details described above"],
            ["[US Census Bureau geocoder](https://geocoding.geo.census.gov)", "Finds your districts", "Your street address or approximate location"],
            ["[Zippopotam.us](https://zippopotam.us)", "Turns a ZIP code into a location", "Your ZIP code"],
            ["Esri map tiles", "Draws the map", "Map image requests from your browser"],
            ["[Replit](https://replit.com)", "Hosting and database", "All account data, stored on our behalf"],
            ["[Trello](https://trello.com)", "Where our team reads feedback", "Feedback you send: your message, the page, whether you were signed in and any reply address"],
          ],
        } },
        { p: "We share personal information beyond these services only if the law requires it." },
        { h: "Keeping and deleting your information" },
        { p: "We keep your account information while your account is open. You can edit your profile and remove follows, positions and reports in the app at any time. To get a copy of your data or delete your whole account, go to Your data in Settings. Deletion removes your account and your data, and can't be undone. Feedback isn't linked to your account, so to have feedback you sent removed, email context@pasquines.us." },
        { h: "Children" },
        { p: "Citizai isn't meant for children under 13, and we don't knowingly collect their information. If you think a child has given us information, contact us and we'll delete it." },
        { h: "Security" },
        { p: `We protect your information with encrypted connections and limited access, but no system is perfect. Report security problems privately to context@pasquines.us, as our [security policy](${SECURITY}) explains.` },
        { h: "Changes" },
        { p: "When this policy changes, we'll update the date at the top. For significant changes, we'll tell you in the app or by email before they take effect." },
        { h: "Contact" },
        { p: "Pasquines and Opsin, context@pasquines.us" },
      ],
    },
    es: {
      title: "Política de privacidad",
      blocks: [
        { p: "Citizai es una herramienta gratuita y de código abierto de información cívica, creada por Pasquines y Opsin. Esta política explica qué recopila Citizai, para qué y qué controlas tú. Se aplica a citiz.ai y a la app de Citizai." },
        { h: "Nuestros compromisos" },
        { ul: [
          "Sin anuncios ni redes publicitarias.",
          "Nunca vendemos, alquilamos ni intercambiamos tu información.",
          "Sin seguimiento de comportamiento y sin analítica de terceros.",
          "La IA solo funciona cuando tú la pides. Leer tu feed no usa IA.",
          "Puedes usar Citizai sin una cuenta. Una cuenta solo añade personalización.",
        ] },
        { h: "Qué recopilamos" },
        { p: "Cuando creas una cuenta, nuestro proveedor de inicio de sesión, Clerk, gestiona tu acceso. Guardamos tu nombre, tu correo electrónico y tu foto de perfil." },
        { p: "Lo que decides contarnos para personalizar Citizai:" },
        { ul: [
          "Tu pueblo o territorio, tu código postal (ZIP) y, si la añades, tu dirección (solo se usa para encontrar tus distritos y representantes)",
          "Intereses, temas que sigues, fuentes de noticias, feeds que añades y cómo quieres que se ordene tu feed",
          "Configuración de idioma, notificaciones y movimiento",
          "Una nota opcional \"sobre mí\" y qué asistente de IA prefieres",
        ] },
        { p: "Datos de perfil opcionales que puedes añadir u omitir: ocupación, afiliación partidista, estado de inscripción electoral y su fecha de vencimiento, y fecha de vencimiento de tu licencia de conducir. Tú decides si los compartes. Si lo haces, Citizai los usa para adaptar a ti sus orientaciones y las respuestas de IA. Citizai funciona por completo sin ellos." },
        { p: "Lo que creas en Citizai: historias guardadas y sus etiquetas, posturas que registras sobre temas, reportes de problemas, calendarios que importas, eventos que añades y tus notificaciones. Los eventos que añades son privados a menos que decidas compartirlos." },
        { p: "Algunas herramientas guardan sus datos solo en tu navegador y nunca nos los envían: notas cívicas, metas, listas de verificación, proyectos de ley que sigues, recordatorios para votar y alertas descartadas. Borrar los datos del sitio en tu navegador los elimina." },
        { p: "Si nos envías comentarios, guardamos tu mensaje, la página desde la que lo enviaste, si habías iniciado sesión y, si la añades, tu dirección de correo para responderte. Los comentarios no están vinculados a tu cuenta." },
        { h: "Cómo la usamos" },
        { ul: [
          "Para mostrarte noticias, reuniones, proyectos de ley y fechas límite del lugar donde vives y de lo que sigues",
          "Para encontrar tus distritos y representantes",
          "Para enviarte las notificaciones que actives",
          "Para hacer funcionar las funciones de IA que pidas",
        ] },
        { p: "No usamos tu información para crear perfiles publicitarios ni la combinamos con datos de otras empresas. Para saber qué funciona, nuestro equipo solo mira totales, como cuántos lectores usan cada función o idioma; no se registra el uso de ningún lector en particular." },
        { h: "Funciones de IA" },
        { p: "Cuando pides una función de IA, como un resumen, una traducción o \"¿Cómo me afecta?\", Citizai envía la solicitud a Google Gemini. Para respuestas personalizadas, puede incluir tu ubicación, idioma, intereses y fuentes, tu nota \"sobre mí\" y los datos de perfil opcionales que hayas decidido compartir. Los resultados que no dependen de datos personales se guardan y se reutilizan para otras personas que pidan lo mismo. Si eliges ChatGPT, Claude o Perplexity como tu asistente, Citizai abre ese servicio en su lugar, y se aplica la política de privacidad de ese servicio." },
        { h: "Servicios que usamos" },
        { table: {
          head: ["Servicio", "Qué hace", "Qué recibe"],
          rows: [
            ["[Clerk](https://clerk.com)", "Inicio de sesión", "Tus datos de acceso"],
            ["[Google Gemini](https://ai.google.dev)", "Funciones de IA que pides", "La solicitud y los datos de perfil descritos arriba"],
            ["[Geocodificador de la Oficina del Censo de EE. UU.](https://geocoding.geo.census.gov)", "Encuentra tus distritos", "Tu dirección o tu ubicación aproximada"],
            ["[Zippopotam.us](https://zippopotam.us)", "Convierte un código postal en una ubicación", "Tu código postal"],
            ["Mosaicos de mapa de Esri", "Dibuja el mapa", "Solicitudes de imágenes del mapa desde tu navegador"],
            ["[Replit](https://replit.com)", "Alojamiento y base de datos", "Todos los datos de las cuentas, guardados en nuestro nombre"],
            ["[Trello](https://trello.com)", "Donde nuestro equipo lee los comentarios", "Los comentarios que envías: tu mensaje, la página, si habías iniciado sesión y tu correo para responderte, si lo das"],
          ],
        } },
        { p: "Solo compartimos información personal fuera de estos servicios si la ley lo exige." },
        { h: "Conservación y eliminación de tu información" },
        { p: "Conservamos la información de tu cuenta mientras tu cuenta esté abierta. Puedes editar tu perfil y quitar los temas que sigues, tus posturas y tus reportes en la app en cualquier momento. Para obtener una copia de tus datos o borrar toda tu cuenta, ve a Tus datos en Configuración. Al borrarla se eliminan tu cuenta y tus datos, y no se puede deshacer. Los comentarios no están vinculados a tu cuenta; para que eliminemos comentarios que enviaste, escribe a context@pasquines.us." },
        { h: "Menores" },
        { p: "Citizai no está pensado para menores de 13 años, y no recopilamos su información a sabiendas. Si crees que un menor nos ha dado información, contáctanos y la borraremos." },
        { h: "Seguridad" },
        { p: `Protegemos tu información con conexiones cifradas y acceso limitado, pero ningún sistema es perfecto. Informa de problemas de seguridad en privado a context@pasquines.us, como explica nuestra [política de seguridad](${SECURITY}).` },
        { h: "Cambios" },
        { p: "Cuando esta política cambie, actualizaremos la fecha que aparece arriba. Si los cambios son importantes, te avisaremos en la app o por correo electrónico antes de que entren en vigor." },
        { h: "Contacto" },
        { p: "Pasquines y Opsin, context@pasquines.us" },
      ],
    },
  },
  terms: {
    en: {
      title: "Terms of use",
      blocks: [
        { p: "These terms cover your use of citiz.ai and the Citizai app, run by Pasquines and Opsin. By using Citizai, you agree to them and to our [privacy policy](/privacy)." },
        { h: "What Citizai is" },
        { p: "Citizai is a free, open-source civic information tool. It gathers civic news from news organizations and public data from government sources, such as meetings, bills, road closures and comment periods, and links each item to where it came from. Citizai is nonpartisan. It isn't a news outlet, a campaign tool or a substitute for official sources." },
        { h: "Check before you act" },
        { p: "We work to keep information accurate and current, but public records change and sources make mistakes. Before you act on a deadline, a meeting time, a road closure or a legal question, confirm it with the official source linked on the item. Citizai's guides and legal rights library give general information, not legal advice." },
        { h: "AI features" },
        { p: "AI summaries, translations and explanations are generated automatically and can be wrong or incomplete. Each one sits next to its source; read the source for anything important." },
        { h: "Your account" },
        { p: "Give accurate information, keep your login to yourself and tell us if you think someone else is using your account. You can stop using Citizai or delete your account in Settings at any time." },
        { h: "What you add" },
        { p: "You own what you add, such as issue reports, events, imported calendars and notes. You let us store and show it as needed to run Citizai. Events you add stay private unless you choose to share them; shared events are visible to other Citizai users. Don't add anything that is unlawful, harassing, misleading, spam, or someone else's private information." },
        { h: "Fair use of the service" },
        { p: "Don't try to break into accounts or systems, overload the service, scrape it in ways that disrupt it, or use its AI features to produce harmful material. We may suspend accounts that do." },
        { h: "Open source and others' content" },
        { p: `Citizai's code is available under the [MIT License](${LICENSE}), so anyone can use and adapt it. The Citizai name and logo belong to Pasquines and Opsin and aren't covered by that license. Projects built on Citizai's code must use their own name and logo and say they are "powered by Citizai." Articles and material from publishers and agencies belong to their owners. Links to other sites are for your convenience; their own terms apply.` },
        { h: "No warranty" },
        { p: "Citizai is provided as is, without warranties of any kind. To the extent the law allows, Pasquines and Opsin aren't liable for losses from using Citizai or relying on its information." },
        { h: "Changes" },
        { p: "We may update these terms and will post the new date at the top; for significant changes, we'll tell you in the app or by email." },
        { h: "Contact" },
        { p: "Pasquines and Opsin, context@pasquines.us" },
      ],
    },
    es: {
      title: "Términos de uso",
      blocks: [
        { p: "Estos términos cubren tu uso de citiz.ai y de la app de Citizai, operados por Pasquines y Opsin. Al usar Citizai, aceptas estos términos y nuestra [política de privacidad](/privacy)." },
        { h: "Qué es Citizai" },
        { p: "Citizai es una herramienta gratuita y de código abierto de información cívica. Reúne noticias cívicas de organizaciones de noticias y datos públicos de fuentes gubernamentales, como reuniones, proyectos de ley, cierres de carreteras y periodos de comentarios, y enlaza cada elemento a su origen. Citizai no es partidista. No es un medio de noticias, ni una herramienta de campaña, ni un sustituto de las fuentes oficiales." },
        { h: "Verifica antes de actuar" },
        { p: "Trabajamos para que la información sea correcta y esté al día, pero los registros públicos cambian y las fuentes cometen errores. Antes de actuar sobre una fecha límite, la hora de una reunión, un cierre de carretera o una cuestión legal, confírmalo con la fuente oficial enlazada en el elemento. Las guías y la biblioteca de derechos de Citizai ofrecen información general, no asesoría legal." },
        { h: "Funciones de IA" },
        { p: "Los resúmenes, las traducciones y las explicaciones de IA se generan automáticamente y pueden ser incorrectos o estar incompletos. Cada uno aparece junto a su fuente; lee la fuente para cualquier cosa importante." },
        { h: "Tu cuenta" },
        { p: "Da información correcta, no compartas tu acceso y avísanos si crees que otra persona está usando tu cuenta. Puedes dejar de usar Citizai o borrar tu cuenta en Configuración en cualquier momento." },
        { h: "Lo que añades" },
        { p: "Lo que añades es tuyo, como reportes de problemas, eventos, calendarios importados y notas. Nos permites guardarlo y mostrarlo en la medida necesaria para que Citizai funcione. Los eventos que añades son privados a menos que decidas compartirlos; los eventos compartidos son visibles para otros usuarios de Citizai. No añadas nada que sea ilegal, acosador, engañoso, spam ni información privada de otra persona." },
        { h: "Uso justo del servicio" },
        { p: "No intentes entrar sin permiso en cuentas o sistemas, sobrecargar el servicio, extraer sus datos de forma que lo afecte ni usar sus funciones de IA para producir material dañino. Podemos suspender las cuentas que lo hagan." },
        { h: "Código abierto y contenido de terceros" },
        { p: `El código de Citizai está disponible bajo la [Licencia MIT](${LICENSE}), así que cualquiera puede usarlo y adaptarlo. El nombre y el logo de Citizai pertenecen a Pasquines y Opsin, y esa licencia no los cubre. Los proyectos creados con el código de Citizai deben usar su propio nombre y logo e indicar que son "powered by Citizai". Los artículos y materiales de editoriales y agencias pertenecen a sus dueños. Los enlaces a otros sitios son para tu conveniencia; se aplican sus propios términos.` },
        { h: "Sin garantía" },
        { p: "Citizai se ofrece tal cual, sin garantías de ningún tipo. En la medida en que la ley lo permita, Pasquines y Opsin no son responsables de pérdidas derivadas de usar Citizai o de confiar en su información." },
        { h: "Cambios" },
        { p: "Podemos actualizar estos términos y publicaremos la nueva fecha arriba; si los cambios son importantes, te avisaremos en la app o por correo electrónico." },
        { h: "Contacto" },
        { p: "Pasquines y Opsin, context@pasquines.us" },
      ],
    },
  },
}

/** Splits text into plain runs and links: [text](url), and the contact address. */
export function inlineParts(text: string): Array<{ text: string; href?: string }> {
  const out: Array<{ text: string; href?: string }> = []
  const pattern = /\[([^\]]+)\]\(([^)]+)\)|(context@pasquines\.us)/g
  let last = 0
  for (const match of text.matchAll(pattern)) {
    if (match.index! > last) out.push({ text: text.slice(last, match.index) })
    out.push(match[3] ? { text: match[3], href: `mailto:${match[3]}` } : { text: match[1], href: match[2] })
    last = match.index! + match[0].length
  }
  if (last < text.length) out.push({ text: text.slice(last) })
  return out
}

/** Plain text of a document, links unwrapped (used to check it against the draft). */
export function plainText(doc: LegalDoc): string {
  const flat = (text: string) => inlineParts(text).map(part => part.text).join("")
  return doc.blocks.map(block =>
    "h" in block ? block.h
      : "p" in block ? flat(block.p)
      : "ul" in block ? block.ul.map(flat).join("\n")
      : [block.table.head.join("\t"), ...block.table.rows.map(row => row.map(flat).join("\t"))].join("\n"),
  ).join("\n")
}
