import type { AuthLanguage } from "@/components/auth/auth-language";
import { Accessibility, Code2, Focus, Link2, Scale, ShieldCheck } from "lucide-react";

type Language = AuthLanguage;

const copy = {
  en: {
    kickerPath: "01 / THE PATH",
    kickerCommunities: "02 / SIX COMMUNITIES",
    kickerScreens: "03 / INSIDE CITIZAI",
    flowTitle: "How Citizai works",
    flowDescription: "From public sources and newsrooms to residents, with links to original sources.",
    sources: "Public sources",
    legislatures: "Legislatures",
    governments: "Governments",
    meetings: "Public meetings",
    newsrooms: "Newsrooms",
    gathers: "Gathers",
    organizes: "Organizes",
    sorts: "Sorts by place + topic",
    links: "Links back to source",
    residents: "Residents",
    feed: "Feed",
    alerts: "Alerts · planned",
    calendar: "Calendar",
    bills: "Bills",
    textEquivalent:
      "Public sources (legislatures, governments and public meetings) and newsrooms → Citizai gathers, organizes, sorts by place and topic, and links back to the original source → residents browse a feed, calendar, and bills. Alerts are planned, not live.",
    communitiesTitle: "A shared civic starting point",
    communitiesDescription: "Six starting communities across the territories and Washington, DC.",
    communitiesEquivalent:
      "The schematic labels Puerto Rico’s archipelago, Guam, the US Virgin Islands, American Samoa, the Northern Mariana Islands, and Washington, DC.",
    communities: [
      "Puerto Rico · archipelago",
      "Guam",
      "US Virgin Islands",
      "American Samoa",
      "Northern Mariana Islands",
      "Washington, DC",
    ],
    galleryTitle: "A clearer view of civic life",
    galleryIntro: "Three ways to follow civic life.",
    feedCaption: "A feed of public civic stories.",
    feedAlt: "Citizai feed with public civic stories and source details.",
    billsCaption: "Bill-search filters, before results are shown.",
    billsAlt: "Citizai bill-search entry dialog with search filters; no result records are shown.",
    calendarCaption: "DEMO calendar · no real appointments.",
    calendarAlt: "DEMO Citizai calendar showing example community meetings and workshops, not real appointments.",
  },
  es: {
    kickerPath: "01 / EL RECORRIDO",
    kickerCommunities: "02 / SEIS COMUNIDADES",
    kickerScreens: "03 / DENTRO DE CITIZAI",
    flowTitle: "Cómo funciona Citizai",
    flowDescription: "De las fuentes públicas y los medios a las personas, con enlaces a las fuentes originales.",
    sources: "Fuentes públicas",
    legislatures: "Legislaturas",
    governments: "Gobiernos",
    meetings: "Reuniones públicas",
    newsrooms: "Medios",
    gathers: "Reúne",
    organizes: "Organiza",
    sorts: "Clasifica por lugar + tema",
    links: "Enlaza a la fuente",
    residents: "Residentes",
    feed: "Feed",
    alerts: "Alertas · planificadas",
    calendar: "Calendario",
    bills: "Proyectos de ley",
    textEquivalent:
      "Fuentes públicas (legislaturas, gobiernos y reuniones públicas) y medios → Citizai reúne, organiza, clasifica por lugar y tema, y enlaza a la fuente original → las personas exploran un feed, calendario y proyectos de ley. Las alertas están planificadas, no disponibles.",
    communitiesTitle: "Un punto de partida compartido",
    communitiesDescription: "Seis comunidades iniciales en los territorios y Washington, D. C.",
    communitiesEquivalent:
      "El esquema identifica el archipiélago de Puerto Rico, Guam, las Islas Vírgenes de EE. UU., Samoa Americana, las Islas Marianas del Norte y Washington, D. C.",
    communities: [
      "Puerto Rico · archipiélago",
      "Guam",
      "Islas Vírgenes de EE. UU.",
      "Samoa Americana",
      "Islas Marianas del Norte",
      "Washington, D. C.",
    ],
    galleryTitle: "Una mirada más clara a la vida cívica",
    galleryIntro: "Tres formas de seguir la vida cívica.",
    feedCaption: "Un feed con noticias cívicas públicas.",
    feedAlt: "Feed de Citizai con noticias cívicas públicas y sus fuentes.",
    billsCaption: "Filtros de búsqueda de proyectos de ley, antes de ver resultados.",
    billsAlt: "Diálogo de búsqueda de proyectos de ley de Citizai con filtros; no se muestran registros de resultados.",
    calendarCaption: "Calendario de EJEMPLO · sin citas reales.",
    calendarAlt: "Calendario de ejemplo de Citizai con reuniones y talleres ficticios, no citas reales.",
  },
} as const;

export function FlowDiagram({ language }: { language: Language }) {
  const text = copy[language];
  return (
    <section className="about-visual-section about-flow-section about-reveal" aria-labelledby="about-flow-title">
      <div className="about-visual-heading">
        <span className="about-visual-kicker" aria-hidden="true">{text.kickerPath}</span>
        <div>
          <h2 id="about-flow-title">{text.flowTitle}</h2>
          <p>{text.flowDescription}</p>
        </div>
      </div>
      <figure className="about-flow-figure">
        <svg className="about-flow-svg about-flow-desktop" viewBox="0 0 1080 390" role="img" aria-labelledby="flow-desktop-title flow-desktop-desc">
          <title id="flow-desktop-title">{text.flowTitle}</title>
          <desc id="flow-desktop-desc">{text.textEquivalent}</desc>
          <defs>
            <marker id="flow-arrow-desktop" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M1 1l8 4-8 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </marker>
          </defs>
          <path className="about-flow-line" d="M282 186H378" markerEnd="url(#flow-arrow-desktop)" />
          <path className="about-flow-line" d="M702 186H798" markerEnd="url(#flow-arrow-desktop)" />
          <rect className="about-flow-source" x="24" y="43" width="258" height="286" rx="18" />
          <text className="about-svg-overline" x="48" y="75">{text.sources}</text>
          <text className="about-svg-main" x="48" y="116">{text.legislatures}</text>
          <text className="about-svg-main" x="48" y="159">{text.governments}</text>
          <text className="about-svg-main" x="48" y="202">{text.meetings}</text>
          <path className="about-flow-divider" d="M48 230h210" />
          <circle className="about-flow-dot" cx="56" cy="270" r="5" />
          <text className="about-svg-main" x="73" y="276">{text.newsrooms}</text>
          <rect className="about-flow-citizai" x="378" y="43" width="324" height="286" rx="18" />
          <text className="about-svg-brand" x="408" y="91">Citizai</text>
          <text className="about-svg-action" x="408" y="139">{text.gathers}</text>
          <text className="about-svg-action" x="408" y="180">{text.organizes}</text>
          <text className="about-svg-action" x="408" y="221">{text.sorts}</text>
          <text className="about-svg-action" x="408" y="262">{text.links}</text>
          <rect className="about-flow-residents" x="798" y="43" width="258" height="286" rx="18" />
          <text className="about-svg-overline" x="824" y="82">{text.residents}</text>
          <text className="about-svg-main" x="824" y="133">{text.feed}</text>
          <text className="about-svg-planned" x="824" y="179">{text.alerts}</text>
          <text className="about-svg-main" x="824" y="225">{text.calendar}</text>
          <text className="about-svg-main" x="824" y="271">{text.bills}</text>
        </svg>
        <svg className="about-flow-svg about-flow-mobile" viewBox="0 0 360 820" role="img" aria-labelledby="flow-mobile-title flow-mobile-desc">
          <title id="flow-mobile-title">{text.flowTitle}</title>
          <desc id="flow-mobile-desc">{text.textEquivalent}</desc>
          <defs>
            <marker id="flow-arrow-mobile" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M1 1l8 4-8 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </marker>
          </defs>
          <rect className="about-flow-source" x="12" y="20" width="336" height="230" rx="16" />
          <text className="about-svg-overline" x="34" y="55">{text.sources}</text>
          <text className="about-svg-main" x="34" y="91">{text.legislatures}</text>
          <text className="about-svg-main" x="34" y="125">{text.governments}</text>
          <text className="about-svg-main" x="34" y="159">{text.meetings}</text>
          <circle className="about-flow-dot" cx="41" cy="201" r="5" />
          <text className="about-svg-main" x="58" y="207">{text.newsrooms}</text>
          <path className="about-flow-line" d="M180 251v34" markerEnd="url(#flow-arrow-mobile)" />
          <rect className="about-flow-citizai" x="12" y="291" width="336" height="244" rx="16" />
          <text className="about-svg-brand" x="34" y="333">Citizai</text>
          <text className="about-svg-action" x="34" y="376">{text.gathers} · {text.organizes}</text>
          <text className="about-svg-action" x="34" y="415">{text.sorts}</text>
          <text className="about-svg-action" x="34" y="454">{text.links}</text>
          <path className="about-flow-line" d="M180 536v34" markerEnd="url(#flow-arrow-mobile)" />
          <rect className="about-flow-residents" x="12" y="576" width="336" height="220" rx="16" />
          <text className="about-svg-overline" x="34" y="611">{text.residents}</text>
          <text className="about-svg-main" x="34" y="650">{text.feed} · {text.calendar}</text>
          <text className="about-svg-main" x="34" y="689">{text.bills}</text>
          <text className="about-svg-planned" x="34" y="733">{text.alerts}</text>
        </svg>
      </figure>
    </section>
  );
}

export function CommunitySchematic({ language }: { language: Language }) {
  const text = copy[language];
  return (
    <section className="about-visual-section about-community-section about-reveal" aria-labelledby="about-communities-title">
      <div className="about-visual-heading">
        <span className="about-visual-kicker" aria-hidden="true">{text.kickerCommunities}</span>
        <div>
          <h2 id="about-communities-title">{text.communitiesTitle}</h2>
          <p>{text.communitiesDescription}</p>
        </div>
      </div>
      <figure className="about-community-figure">
        <svg className="about-community-desktop" viewBox="0 0 1000 360" role="img" aria-labelledby="community-title community-desc">
          <title id="community-title">{text.communitiesTitle}</title>
          <desc id="community-desc">{text.communitiesEquivalent}</desc>
          <path className="about-community-route" d="M206 100C360 154 458 160 500 178M794 97C650 144 570 160 500 178M177 267C332 222 420 196 500 178M817 268C671 222 579 194 500 178" />
          <circle className="about-community-hub" cx="500" cy="178" r="24" />
          <text className="about-community-hub-label" x="500" y="182" textAnchor="middle">Citizai</text>
          <g className="about-community-place">
            <circle cx="178" cy="91" r="8" />
            <circle cx="195" cy="80" r="4" />
            <circle cx="205" cy="99" r="5" />
            <text x="36" y="57">{text.communities[0]}</text>
          </g>
          <g className="about-community-place">
            <circle cx="800" cy="91" r="8" />
            <text x="824" y="97">{text.communities[1]}</text>
          </g>
          <g className="about-community-place">
            <circle cx="178" cy="268" r="8" />
            <circle cx="194" cy="259" r="4" />
            <circle cx="199" cy="277" r="4" />
            <text x="36" y="310">{text.communities[2]}</text>
          </g>
          <g className="about-community-place">
            <circle cx="800" cy="268" r="8" />
            <text x="824" y="274">{text.communities[3]}</text>
          </g>
          <g className="about-community-place">
            <circle cx="496" cy="56" r="8" />
            <circle cx="514" cy="45" r="4" />
            <circle cx="525" cy="61" r="4" />
            <text x="531" y="39">{text.communities[4]}</text>
          </g>
          <g className="about-community-place">
            <circle cx="500" cy="301" r="8" />
            <text x="500" y="340" textAnchor="middle">{text.communities[5]}</text>
          </g>
        </svg>
        <svg className="about-community-mobile" viewBox="0 0 360 450" role="img" aria-labelledby="community-mobile-title community-mobile-desc">
          <title id="community-mobile-title">{text.communitiesTitle}</title>
          <desc id="community-mobile-desc">{text.communitiesEquivalent}</desc>
          <text className="about-community-mobile-brand" x="48" y="42">Citizai</text>
          <path className="about-community-mobile-route" d="M27 61v348" />
          {text.communities.map((community, index) => {
            const y = 93 + index * 57;
            return (
              <g className="about-community-mobile-place" key={community}>
                <circle cx="27" cy={y - 4} r="6" />
                <text x="48" y={y}>{community}</text>
              </g>
            );
          })}
        </svg>
      </figure>
    </section>
  );
}

export function ProductScreens({ language }: { language: Language }) {
  const text = copy[language];
  const screens = [
    { name: "feed", caption: text.feedCaption, alt: text.feedAlt },
    { name: "bills", caption: text.billsCaption, alt: text.billsAlt },
    { name: "calendar", caption: text.calendarCaption, alt: text.calendarAlt },
  ] as const;
  return (
    <section className="about-visual-section about-screens-section about-reveal" aria-labelledby="about-screens-title">
      <div className="about-visual-heading">
        <span className="about-visual-kicker" aria-hidden="true">{text.kickerScreens}</span>
        <div>
          <h2 id="about-screens-title">{text.galleryTitle}</h2>
          <p>{text.galleryIntro}</p>
        </div>
      </div>
      <div className="about-screen-grid">
        {screens.map((screen) => {
          const base = `/images/about/${screen.name}-${language}`;
          return (
            <figure className="about-screen-card" key={screen.name}>
              <div className="about-device-frame">
                <div className="about-device-bar" aria-hidden="true"><i /><i /><i /></div>
                <img
                  src={`${base}-1440.webp`}
                  srcSet={`${base}-720.webp 720w, ${base}-1440.webp 1440w`}
                  sizes={screen.name === "feed"
                    ? "(max-width: 640px) calc(100vw - 48px), (max-width: 760px) 580px, (max-width: 1008px) calc(100vw - 68px), 940px"
                    : "(max-width: 640px) calc(100vw - 48px), (max-width: 760px) 580px, (max-width: 1008px) calc((100vw - 104px) / 2), 448px"}
                  width="1440"
                  height="900"
                  loading="lazy"
                  decoding="async"
                  alt={screen.alt}
                />
              </div>
              <figcaption>{screen.caption}</figcaption>
            </figure>
          );
        })}
      </div>
    </section>
  );
}

export function AboutVisuals({ language }: { language: Language }) {
  return (
    <div className="about-visuals">
      <FlowDiagram language={language} />
      <CommunitySchematic language={language} />
      <ProductScreens language={language} />
    </div>
  );
}

export function PrincipleIcon({ kind }: { kind: number }) {
  const Icon = [Scale, Link2, ShieldCheck, Accessibility, Code2, Focus][kind];
  return <Icon className="about-principle-icon" aria-hidden="true" focusable="false" />;
}
