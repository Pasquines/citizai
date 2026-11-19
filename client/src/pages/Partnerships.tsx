import { useEffect } from "react";
import { Link, useLocation } from "wouter";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Code2,
  HeartHandshake,
  Landmark,
  Newspaper,
  Scale,
  UsersRound,
} from "lucide-react";
import citizaiIcon from "@assets/Citizai_icon_1773704198364.png";
import { rememberAuthLanguage, useAuthLanguage } from "@/components/auth/auth-language";
import "./partnerships.css";

type PartnerType =
  | "newsrooms"
  | "governments"
  | "civic-organizations"
  | "developers"
  | "funders";

type Props = { type?: PartnerType | "overview" };

const audiences: Array<{
  slug: PartnerType;
  icon: typeof Newspaper;
  title: [string, string];
  summary: [string, string];
  eyebrow: [string, string];
}> = [
  {
    slug: "newsrooms",
    icon: Newspaper,
    title: ["Local & community newsrooms", "Medios locales y comunitarios"],
    summary: [
      "Surface local reporting beside the civic information residents need.",
      "Presenta el periodismo local junto a la información cívica que necesita la comunidad.",
    ],
    eyebrow: ["For journalism", "Para el periodismo"],
  },
  {
    slug: "governments",
    icon: Landmark,
    title: ["Public offices & legislatures", "Oficinas públicas y legislaturas"],
    summary: [
      "Make official notices, meetings, and legislation easier to find.",
      "Facilita encontrar avisos oficiales, reuniones y legislación.",
    ],
    eyebrow: ["For public service", "Para el servicio público"],
  },
  {
    slug: "civic-organizations",
    icon: UsersRound,
    title: ["Civic organizations", "Organizaciones cívicas"],
    summary: [
      "Help people find practical guides, events, and civic deadlines.",
      "Ayuda a encontrar guías prácticas, eventos y fechas cívicas.",
    ],
    eyebrow: ["For community groups", "Para grupos comunitarios"],
  },
  {
    slug: "developers",
    icon: Code2,
    title: ["Developers & adopters", "Desarrolladores y quienes adoptan"],
    summary: [
      "Reuse, self-host, or contribute to an open-source civic app.",
      "Reutiliza, aloja o contribuye a una aplicación cívica de código abierto.",
    ],
    eyebrow: ["For open source", "Para el código abierto"],
  },
  {
    slug: "funders",
    icon: HeartHandshake,
    title: ["Funders & supporters", "Financiadores y colaboradores"],
    summary: [
      "Support nonprofit work that makes civic information more accessible.",
      "Apoya el trabajo sin fines de lucro que acerca la información cívica.",
    ],
    eyebrow: ["For supporters", "Para quienes apoyan"],
  },
];

const detail: Record<
  PartnerType,
  {
    title: [string, string];
    intro: [string, string];
    icon: typeof Newspaper;
    sections: Array<{ heading: [string, string]; body: [string, string] }>;
    points: Array<[string, string]>;
    email: string;
    cta: [string, string];
  }
> = {
  newsrooms: {
    title: ["For local and community newsrooms", "Para medios locales y comunitarios"],
    intro: [
      "Local reporting belongs beside the public information it helps explain. Citizai can surface newsroom RSS stories alongside official civic information for residents.",
      "El periodismo local merece estar junto a la información pública que ayuda a explicar. Citizai puede presentar noticias de medios mediante RSS junto a información cívica oficial.",
    ],
    icon: Newspaper,
    sections: [
      {
        heading: ["A useful place in the civic picture", "Un lugar útil en el panorama cívico"],
        body: [
          "RSS is the current way to bring newsroom stories into the app. Easier tracking of public meetings and deadlines is Planned.",
          "RSS es la forma actual de incorporar noticias de medios a la aplicación. Está planificado facilitar el seguimiento de reuniones públicas y fechas límite.",
        ],
      },
      {
        heading: ["Your newsroom stays in charge", "Tu medio conserva el control"],
        body: [
          "Your publication retains its editorial judgment and control over its reporting. Citizai is a place to make relevant stories easier to encounter, not to direct coverage.",
          "Tu publicación mantiene su criterio editorial y el control de su cobertura. Citizai ayuda a que las noticias relevantes sean más fáciles de encontrar; no dirige la cobertura.",
        ],
      },
    ],
    points: [
      ["RSS stories can appear beside official civic information.", "Las noticias RSS pueden aparecer junto a información cívica oficial."],
      ["Planned: make public meetings and deadlines easier to track alongside legislation.", "Planificado: facilitar el seguimiento de reuniones públicas y fechas límite junto con la legislación."],
      ["Reporting and editorial decisions remain yours.", "La cobertura y las decisiones editoriales siguen siendo tuyas."],
    ],
    email: "newsroom",
    cta: ["Talk about a newsroom partnership", "Conversemos sobre una colaboración con medios"],
  },
  governments: {
    title: ["For public offices and legislatures", "Para oficinas públicas y legislaturas"],
    intro: [
      "Citizai helps residents find civic information and links them to official sources. Clear, machine-readable public information makes that work easier.",
      "Citizai ayuda a la comunidad a encontrar información cívica y la dirige a fuentes oficiales. La información pública clara y legible por máquinas facilita ese trabajo.",
    ],
    icon: Landmark,
    sections: [
      {
        heading: ["Publish information people can use", "Publica información que la gente pueda usar"],
        body: [
          "RSS feeds, ICS calendars, and open data notices about meetings, legislation, and public comment help civic tools share timely information accurately.",
          "Los canales RSS, calendarios ICS y avisos de datos abiertos sobre reuniones, legislación y comentarios públicos ayudan a compartir información oportuna y precisa.",
        ],
      },
      {
        heading: ["Keep the official source visible", "Mantén visible la fuente oficial"],
        body: [
          "Citizai links residents to the original government source so they can check details and act through the official channel.",
          "Citizai enlaza a la comunidad con la fuente gubernamental original para que pueda verificar detalles y realizar gestiones por el canal oficial.",
        ],
      },
    ],
    points: [
      ["RSS, ICS, and open data are useful formats for notices and public calendars.", "RSS, ICS y los datos abiertos son formatos útiles para avisos y calendarios públicos."],
      ["Links point people back to official information.", "Los enlaces llevan a las personas de vuelta a la información oficial."],
      ["Citizai points readers to the original official source.", "Citizai dirige a quienes leen a la fuente oficial original."],
    ],
    email: "government",
    cta: ["Discuss public information", "Conversemos sobre información pública"],
  },
  "civic-organizations": {
    title: ["For civic and community organizations", "Para organizaciones cívicas y comunitarias"],
    intro: [
      "Civic information is most useful when people can turn it into a practical next step. Organizations can help residents find events, deadlines, guides, and clear action checklists.",
      "La información cívica es más útil cuando permite dar un próximo paso concreto. Las organizaciones pueden ayudar a encontrar eventos, fechas límite, guías y listas de acciones claras.",
    ],
    icon: UsersRound,
    sections: [
      {
        heading: ["Practical information, clearly presented", "Información práctica y clara"],
        body: [
          "Organizations can propose nonpartisan guides, events, and deadlines. The Americans of Conscience Checklist is an example of a checklist format, not advocacy content Citizai republishes.",
          "Las organizaciones pueden proponer guías, eventos y fechas no partidistas. Americans of Conscience Checklist es un ejemplo de formato de lista, no de contenido de incidencia que Citizai vuelva a publicar.",
        ],
      },
      {
        heading: ["Nonpartisan by design", "Un enfoque no partidista"],
        body: [
          "Citizai is nonpartisan. It does not host advocacy or campaign content. Information should help people understand civic processes without telling them which side to support.",
          "Citizai es no partidista. No aloja contenido de defensa de causas ni de campañas. La información debe ayudar a entender los procesos cívicos sin decirle a nadie qué postura apoyar.",
        ],
      },
    ],
    points: [
      ["Contact us to discuss nonpartisan events, deadlines, and guides.", "Escríbenos para conversar sobre eventos, fechas y guías no partidistas."],
      ["Planned: a way to share civic checklists; no submission portal is available yet.", "Planificado: una forma de compartir listas cívicas; todavía no hay un portal para enviarlas."],
      ["Advocacy and campaign content are not part of Citizai.", "El contenido de defensa de causas y campañas no forma parte de Citizai."],
    ],
    email: "civic organization",
    cta: ["Discuss a civic resource", "Conversemos sobre un recurso cívico"],
  },
  developers: {
    title: ["For developers and open-source adopters", "Para desarrolladores y quienes adoptan código abierto"],
    intro: [
      "Citizai is open-source software under the MIT License. Developers can reuse the code, self-host it, or contribute to the project.",
      "Citizai es software de código abierto bajo la licencia MIT. Puedes reutilizar el código, alojarlo por tu cuenta o contribuir al proyecto.",
    ],
    icon: Code2,
    sections: [
      {
        heading: ["Built to be adapted", "Hecho para adaptarse"],
        body: [
          "The project starts with civic information for US territories and Washington, DC, and is built for adaptation by any community.",
          "El proyecto comienza con información cívica para los territorios de EE. UU. y Washington, D. C., y está hecho para adaptarse a cualquier comunidad.",
        ],
      },
      {
        heading: ["A straightforward way to get involved", "Una forma directa de participar"],
        body: [
          "Reuse and self-hosting are permitted under the MIT License. If you want to contribute or discuss adapting Citizai, get in touch with the team.",
          "La licencia MIT permite reutilizar y alojar el proyecto. Si quieres contribuir o conversar sobre cómo adaptar Citizai, comunícate con el equipo.",
        ],
      },
    ],
    points: [
      ["MIT-licensed code can be reused and self-hosted.", "El código con licencia MIT se puede reutilizar y alojar por cuenta propia."],
      ["Contributions and community adaptations are welcome to discuss.", "Podemos conversar sobre contribuciones y adaptaciones comunitarias."],
      ["The public GitHub link is coming soon.", "El enlace público de GitHub estará disponible próximamente."],
    ],
    email: "developer",
    cta: ["Talk with the project team", "Conversa con el equipo del proyecto"],
  },
  funders: {
    title: ["For funders and supporters", "Para financiadores y colaboradores"],
    intro: [
      "Support helps Pasquines continue nonprofit civic-information work and develop Citizai as a free, open-source public resource.",
      "El apoyo permite a Pasquines continuar su labor sin fines de lucro de información cívica y desarrollar Citizai como un recurso público, gratuito y de código abierto.",
    ],
    icon: HeartHandshake,
    sections: [
      {
        heading: ["A nonprofit newsroom, working in public", "Un medio sin fines de lucro que trabaja para el público"],
        body: [
          "Pasquines is a nonprofit newsroom covering the US territories since 2013. Citizai is made by Pasquines with Opsin Design.",
          "Pasquines es un medio sin fines de lucro que cubre los territorios de EE. UU. desde 2013. Citizai es una iniciativa de Pasquines junto a Opsin Design.",
        ],
      },
      {
        heading: ["Learn more before deciding", "Conoce más antes de decidir"],
        body: [
          "We welcome a conversation about the work, current needs, and ways to support it. Contact us to learn more; there is no sign-up form or funding promise here.",
          "Estamos disponibles para conversar sobre el trabajo, las necesidades actuales y las formas de apoyarlo. Escríbenos para conocer más; aquí no hay formularios ni promesas de financiamiento.",
        ],
      },
    ],
    points: [
      ["Support Pasquines' nonprofit civic-information work.", "Apoya la labor de información cívica sin fines de lucro de Pasquines."],
      ["Citizai is free and open source.", "Citizai es gratuito y de código abierto."],
      ["Contact the team to learn more about supporting the work.", "Comunícate con el equipo para conocer más sobre cómo apoyar el trabajo."],
    ],
    email: "funder",
    cta: ["Ask about supporting the work", "Consulta cómo apoyar el trabajo"],
  },
};

function mailto(subject: string) {
  return `mailto:context@pasquines.us?subject=${encodeURIComponent(`Citizai partnership: ${subject}`)}`;
}

function LangSwitch({ language }: { language: "en" | "es" }) {
  return (
    <div className="partnership-language" role="group" aria-label={language === "en" ? "Choose language" : "Elegir idioma"}>
      <button type="button" aria-pressed={language === "en"} onClick={() => rememberAuthLanguage("en")}>EN</button>
      <button type="button" aria-pressed={language === "es"} onClick={() => rememberAuthLanguage("es")}>ES</button>
    </div>
  );
}

export default function Partnerships({ type }: Props) {
  const language = useAuthLanguage();
  const [pathname] = useLocation();
  const inferred = pathname.split("/").filter(Boolean)[1] as PartnerType | undefined;
  const currentType = type === "overview" ? undefined : type ?? inferred;
  const content = currentType && currentType in detail ? detail[currentType] : undefined;
  const isEs = language === "es";

  useEffect(() => {
    const previous = document.documentElement.lang;
    document.documentElement.lang = language;
    return () => { document.documentElement.lang = previous; };
  }, [language]);

  const t = (en: string, es: string) => isEs ? es : en;

  return (
    <div className="partnership-page" lang={language}>
      <a className="partnership-skip" href="#partnership-main">{t("Skip to content", "Saltar al contenido")}</a>
      <header className="partnership-header">
        <div className="partnership-header-inner">
          <Link href="/" className="partnership-brand" aria-label={t("Citizai home", "Inicio de Citizai")}>
            <img src={citizaiIcon} alt="" />
            <span>Citizai</span>
          </Link>
          <nav className="partnership-nav" aria-label={t("Main navigation", "Navegación principal")}>
            <Link href="/partners" aria-current={!content ? "page" : undefined}>{t("Partnerships", "Colaboraciones")}</Link>
            <LangSwitch language={language} />
          </nav>
        </div>
      </header>

      <main id="partnership-main" className="partnership-main" tabIndex={-1}>
        {content ? (
          <article className="partnership-detail">
            <div className="partnership-detail-top reveal">
              <Link href="/partners" className="partnership-back"><ArrowLeft aria-hidden="true" />{t("All partnerships", "Todas las colaboraciones")}</Link>
              <span className="partnership-kicker">{t("PARTNERSHIPS", "COLABORACIONES")} <span aria-hidden="true">/</span> {audiences.find((item) => item.slug === currentType)?.eyebrow[isEs ? 1 : 0]}</span>
              <div className="partnership-title-row">
                <div className="partnership-title-icon"><content.icon aria-hidden="true" /></div>
                <div>
                  <h1>{content.title[isEs ? 1 : 0]}</h1>
                  <p className="partnership-lede">{content.intro[isEs ? 1 : 0]}</p>
                </div>
              </div>
            </div>

            <section className="partnership-detail-grid reveal" aria-label={t("Partnership information", "Información sobre colaboraciones")}>
              <div className="partnership-story">
                {content.sections.map((section, index) => (
                  <section className="partnership-copy-block" key={section.heading[0]}>
                    <span className="partnership-index">0{index + 1}</span>
                    <div>
                      <h2>{section.heading[isEs ? 1 : 0]}</h2>
                      <p>{section.body[isEs ? 1 : 0]}</p>
                    </div>
                  </section>
                ))}
              </div>
              <aside className="partnership-summary">
                <h2>{t("What this can look like", "Qué puede incluir")}</h2>
                <ul>
                  {content.points.map((point) => (
                    <li key={point[0]}><Check aria-hidden="true" /><span>{point[isEs ? 1 : 0]}</span></li>
                  ))}
                </ul>
                {currentType === "developers" && (
                  <p className="partnership-coming">{t("GitHub: coming soon", "GitHub: próximamente")}</p>
                )}
              </aside>
            </section>
            <section className="partnership-next reveal">
              <div>
                <span className="partnership-kicker">{t("A shared starting point", "Un punto de partida común")}</span>
                <h2>{t("Questions about working together?", "¿Quieres conversar sobre una colaboración?")}</h2>
              </div>
              <a href={mailto(content.email)} className="partnership-button">
                {content.cta[isEs ? 1 : 0]} <ArrowRight aria-hidden="true" />
              </a>
            </section>
          </article>
        ) : (
          <div className="partnership-overview">
            <section className="partnership-hero reveal">
              <div className="partnership-hero-copy">
                <span className="partnership-kicker">{t("OPEN, FREE, BUILT FOR COMMUNITIES", "ABIERTO, GRATUITO, HECHO PARA COMUNIDADES")}</span>
                <h1>{t("Partner with Citizai", "Colabora con Citizai")}</h1>
                <p className="partnership-lede">
                  {t(
                    "Citizai is a free, open-source civic-information app made by Pasquines, a nonprofit newsroom covering the US territories since 2013, with Opsin Design. It starts in the US territories and Washington, DC, and is built for adaptation by any community.",
                    "Citizai es una aplicación gratuita y de código abierto sobre información cívica, creada por Pasquines —un medio sin fines de lucro que cubre los territorios de EE. UU. desde 2013— junto a Opsin Design. Comienza en los territorios de EE. UU. y Washington, D. C., y está hecha para adaptarse a cualquier comunidad.",
                  )}
                </p>
                <a href={mailto("general")} className="partnership-button partnership-button-primary">
                  {t("Start a conversation", "Inicia una conversación")} <ArrowRight aria-hidden="true" />
                </a>
              </div>
              <div className="partnership-hero-art" aria-hidden="true">
                <div className="partnership-orbit orbit-one" />
                <div className="partnership-orbit orbit-two" />
                <div className="partnership-art-center"><img src={citizaiIcon} alt="" /></div>
                <span className="partnership-art-label label-top">{t("PUBLIC", "PÚBLICO")}</span>
                <span className="partnership-art-label label-left">{t("LOCAL", "LOCAL")}</span>
                <span className="partnership-art-label label-right">{t("OPEN", "ABIERTO")}</span>
                <span className="partnership-art-label label-bottom">CIVIC</span>
              </div>
            </section>

            <section className="partnership-principles reveal" aria-label={t("About the project", "Sobre el proyecto")}>
              <div className="principle-heading">
                <span className="partnership-kicker">{t("A PRACTICAL INVITATION", "UNA INVITACIÓN PRÁCTICA")}</span>
                <h2>{t("Better civic information takes a community.", "Mejor información cívica requiere de una comunidad.")}</h2>
              </div>
              <div className="principle-note">
                <Scale aria-hidden="true" />
                <p>{t(
                  "We describe what exists today, and where partners may help shape what comes next. No inflated promises; just a shared interest in useful public information.",
                  "Describimos lo que existe hoy y dónde las colaboraciones pueden ayudar a definir lo que sigue. Sin promesas exageradas: solo el interés común en información pública útil.",
                )}</p>
              </div>
            </section>

            <section className="partnership-audiences reveal" aria-labelledby="partnership-audience-title">
              <div className="partnership-section-heading">
                <div>
                  <span className="partnership-kicker">{t("FIND YOUR PLACE", "ENCUENTRA TU ESPACIO")}</span>
                  <h2 id="partnership-audience-title">{t("Ways to work together", "Formas de colaborar")}</h2>
                </div>
                <p>{t("Choose the conversation closest to your work.", "Elige la conversación más cercana a tu trabajo.")}</p>
              </div>
              <div className="partnership-audience-list">
                {audiences.map(({ slug, icon: Icon, title, summary, eyebrow }, index) => (
                  <Link href={`/partners/${slug}`} className="partnership-audience-card" key={slug}>
                    <span className="audience-count">0{index + 1}</span>
                    <span className="audience-icon"><Icon aria-hidden="true" /></span>
                    <span className="audience-copy">
                      <span className="partnership-kicker">{eyebrow[isEs ? 1 : 0]}</span>
                      <strong>{title[isEs ? 1 : 0]}</strong>
                      <span className="audience-summary">{summary[isEs ? 1 : 0]}</span>
                    </span>
                    <ArrowRight className="audience-arrow" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </section>

            <section className="partnership-footnote reveal">
              <div className="footnote-mark"><CalendarDays aria-hidden="true" /></div>
              <div>
                <span className="partnership-kicker">{t("CURRENT SCOPE", "ALCANCE ACTUAL")}</span>
                <h2>{t("Clear about what is here now.", "Claridad sobre lo que existe hoy.")}</h2>
                <p>{t(
                  "Citizai currently brings civic information together and links people to its official sources. Any future capability is labeled Planned on the relevant page.",
                  "Actualmente, Citizai reúne información cívica y enlaza a las personas con sus fuentes oficiales. Toda capacidad futura está marcada como Planificada en la página correspondiente.",
                )}</p>
              </div>
            </section>
            <section className="partnership-next reveal">
              <h2>{t("Questions about partnering?", "¿Preguntas sobre una colaboración?")}</h2>
              <a href={mailto("general")} className="partnership-button">
                {t("Email the Citizai team", "Escribe al equipo de Citizai")} <ArrowRight aria-hidden="true" />
              </a>
            </section>
          </div>
        )}
      </main>

      <footer className="partnership-footer">
        <div className="partnership-footer-inner">
          <Link href="/" className="partnership-footer-brand"><img src={citizaiIcon} alt="" />Citizai</Link>
          <p>{t("Made by Pasquines with Opsin Design.", "Creado por Pasquines junto a Opsin Design.")}</p>
          <Link href="/partners">{t("Partnerships", "Colaboraciones")}</Link>
        </div>
      </footer>
    </div>
  );
}
