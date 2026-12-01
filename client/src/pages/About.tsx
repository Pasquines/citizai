import { useEffect } from "react";
import { Heart } from "lucide-react";
import { Link } from "wouter";
import { useAuthLanguage } from "@/components/auth/auth-language";
import { SiteSettingsMenu } from "@/components/SiteSettingsMenu";
import { SiteBrand } from "@/components/SiteBrand";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter, DONATE, DRIVE, REPO, DOCS_SITE, OPEN_SOURCE_LIVE } from "@/components/SiteFooter";
import { introItem } from "@/lib/page-motion";
import { FlowDiagram, CommunitySchematic, ProductScreens, PrincipleIcon } from "@/components/about/AboutVisuals";
import { IconSchematic } from "@/components/about/IconSchematic";
import "@/components/about/AboutVisuals.css";
import "./about.css";

const principles = [
  {
    title: ["Nonpartisan", "No partidista"],
    body: ["No side, no candidate, no agenda.", "Sin bandos, candidaturas ni agendas."],
  },
  {
    title: ["Sourced", "Con fuentes"],
    body: ["Every item links to where it came from.", "Cada elemento enlaza a su fuente."],
  },
  {
    title: ["Private", "Privacidad"],
    body: ["No behavioral tracking.", "Sin seguimiento de comportamiento."],
  },
  {
    title: ["Accessible", "Accesible"],
    body: ["Works with keyboards, screen readers and readable contrast.", "Funciona con teclado, lectores de pantalla y buen contraste."],
  },
  {
    title: ["Open", "Abierto"],
    body: ["Free, open-source code anyone can reuse.", "Código gratuito y abierto que cualquiera puede reutilizar."],
  },
  {
    title: ["Useful, not addictive", "Útil, no adictivo"],
    body: ["Built to inform, not to keep you scrolling.", "Hecho para informar, no para que sigas desplazándote."],
  },
] as const;

export default function About() {
  const language = useAuthLanguage();
  const isEs = language === "es";
  const t = (english: string, spanish: string) => (isEs ? spanish : english);

  useEffect(() => {
    const previousLanguage = document.documentElement.lang;
    document.documentElement.lang = language;
    return () => {
      document.documentElement.lang = previousLanguage;
    };
  }, [language]);

  return (
    <div className="about-page about-story" lang={language}>
      <a className="about-skip" href="#about-main">
        {t("Skip to content", "Saltar al contenido")}
      </a>

      <SiteHeader />

      <main id="about-main" className="about-main" tabIndex={-1}>
        <article>
          <section className="about-intro has-mark about-reveal" aria-labelledby="about-title">
            <div>
            <p className="about-eyebrow" {...introItem(0)}>{t("About", "Acerca de")}</p>
            <h1 id="about-title" {...introItem(1)}>{t("Civic life, in one calm place", "La vida cívica, en un solo lugar tranquilo")}</h1>
            <p className="about-lead" {...introItem(2)}>
              {t(
                "Citizai helps people keep up with everyday civic life: public meetings, legislation, road closures, and chances to comment. It works outside the noise of social media, so the information stays calm, clear, and reliable.",
                "Citizai ayuda a las personas a mantenerse al día con la vida cívica cotidiana: reuniones públicas, legislación, cierres de carreteras y oportunidades para opinar. Funciona fuera del ruido de las redes sociales para que la información sea tranquila, clara y confiable.",
              )}
            </p>
            </div>
            <div {...introItem(3)}><IconSchematic language={isEs ? "es" : "en"} /></div>
          </section>

          <div {...introItem(4)}><FlowDiagram language={language} /></div>

          <section className="about-section about-reveal" aria-labelledby="about-problem">
            <div className="about-section-number" aria-hidden="true">01</div>
            <div>
              <h2 id="about-problem">{t("The problem", "El problema")}</h2>
              <p>
                {t(
                  "Civic information is spread across many websites, each organized differently and hard to follow as things change. Local newsrooms don't have the staff to track all of it. Social media is a poor place to find it. So people miss meetings, deadlines, and decisions that affect them.",
                  "La información cívica está dispersa en muchos sitios web, cada uno organizado de manera distinta y difícil de seguir cuando las cosas cambian. Los medios locales no tienen suficiente personal para darle seguimiento a todo. Las redes sociales no son un buen lugar para encontrarla. Por eso, la gente se pierde reuniones, fechas límite y decisiones que le afectan.",
                )}
              </p>
            </div>
          </section>

          <section className="about-section about-section-list about-reveal" aria-labelledby="about-does">
            <div className="about-section-number" aria-hidden="true">02</div>
            <div>
              <h2 id="about-does">{t("What Citizai does", "Qué hace Citizai")}</h2>
              <ul className="about-action-list">
                <li>{t("Gathers civic information from public sources and newsrooms.", "Reúne información cívica de fuentes públicas y medios de comunicación.")}</li>
                <li>{t("Puts it in a consistent, easy-to-read format.", "La presenta en un formato coherente y fácil de leer.")}</li>
                <li>{t("Shows what matters to you, by place and topic.", "Muestra lo que te importa según el lugar y el tema.")}</li>
                <li>{t("Works in English and Spanish.", "Funciona en inglés y español.")}</li>
              </ul>
            </div>
          </section>

          <ProductScreens language={language} />

          <section className="about-section about-reveal" aria-labelledby="about-starts">
            <div className="about-section-number" aria-hidden="true">03</div>
            <div>
              <h2 id="about-starts">{t("Where it starts", "Dónde comienza")}</h2>
              <p>
                {t(
                  "Citizai begins in the US territories (Puerto Rico, Guam, the US Virgin Islands, American Samoa, and the Northern Mariana Islands) and Washington, DC, where civic information gaps are wide. It's built so any community can adapt it.",
                  "Citizai comienza en los territorios de EE. UU. (Puerto Rico, un archipiélago, Guam, las Islas Vírgenes de EE. UU., Samoa Americana y las Islas Marianas del Norte) y Washington, D. C., donde las brechas de información cívica son amplias. Está hecho para que cualquier comunidad pueda adaptarlo.",
                )}
              </p>
            </div>
          </section>

          <CommunitySchematic language={language} />

          <section className="about-principles about-reveal" aria-labelledby="about-stand">
            <div className="about-principles-heading">
              <div className="about-section-number" aria-hidden="true">04</div>
              <div>
                <h2 id="about-stand">{t("What we stand by", "Nuestros principios")}</h2>
              </div>
            </div>
            <div className="about-principle-grid" data-motion-list>
              {principles.map((principle, index) => (
                <article className="about-principle" key={principle.title[0]}>
                  <div className="about-principle-top">
                    <span className="about-principle-icon-wrap"><PrincipleIcon kind={index} /></span>
                    <span className="about-principle-index" aria-hidden="true">0{index + 1}</span>
                  </div>
                  <h3>{principle.title[isEs ? 1 : 0]}</h3>
                  <p>{principle.body[isEs ? 1 : 0]}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="about-section about-reveal" aria-labelledby="about-ai">
            <div className="about-section-number" aria-hidden="true">05</div>
            <div>
              <h2 id="about-ai">{t("How we use AI", "Cómo usamos la IA")}</h2>
              <p>
                {t(
                  "AI helps Citizai read public documents, organize them, and sort what's relevant. It does not write the news or try to persuade anyone, and there is no engagement algorithm deciding what you see.",
                  "La IA ayuda a Citizai a leer documentos públicos, organizarlos y separar lo relevante. No escribe las noticias ni intenta persuadir a nadie, y ningún algoritmo de interacción decide lo que ves.",
                )}
              </p>
            </div>
          </section>

          <section className="about-section about-reveal" aria-labelledby="about-not">
            <div className="about-section-number" aria-hidden="true">06</div>
            <div>
              <h2 id="about-not">{t("What Citizai is not", "Lo que Citizai no es")}</h2>
              <div className="about-comparison">
                <section className="about-comparison-column" aria-labelledby="about-is">
                  <h3 id="about-is">{t("What Citizai is", "Qué es Citizai")}</h3>
                  <p>
                    {t(
                      "Citizai helps people keep up with everyday civic life: public meetings, legislation, road closures, and chances to comment. It puts civic information in a consistent, easy-to-read format, by place and topic.",
                      "Citizai ayuda a las personas a mantenerse al día con la vida cívica cotidiana: reuniones públicas, legislación, cierres de carreteras y oportunidades para opinar. Presenta la información cívica en un formato coherente y fácil de leer, según el lugar y el tema.",
                    )}
                  </p>
                </section>
                <section className="about-comparison-column" aria-labelledby="about-not-title">
                  <h3 id="about-not-title">{t("What it is not", "Lo que no es")}</h3>
                  <p>
                    {t(
                      "It isn't a social network, an advocacy tool, or a replacement for journalism. Reporters still do the reporting; Citizai helps their work and public information reach people.",
                      "No es una red social, una herramienta de incidencia ni un reemplazo del periodismo. Las personas reporteras siguen haciendo su trabajo; Citizai ayuda a que su labor y la información pública lleguen a la gente.",
                    )}
                  </p>
                </section>
              </div>
            </div>
          </section>

          <section className="about-section about-reveal" aria-labelledby="about-docs">
            <div className="about-section-number" aria-hidden="true">07</div>
            <div>
              <h2 id="about-docs">{t("Research and documentation", "Investigación y documentación")}</h2>
              <p>
                {t(
                  "The research behind Citizai, and how to use, run or build on it.",
                  "La investigación detrás de Citizai y cómo usarlo, instalarlo o construir sobre él.",
                )}
              </p>
              <ul className="about-doc-list">
                {[
                  ...(OPEN_SOURCE_LIVE ? [
                    { href: DOCS_SITE, label: t("Documentation", "Documentación"), note: t("Guides for residents, newsrooms, governments and developers", "Guías para residentes, medios, gobiernos y desarrolladores") },
                    { href: REPO, label: t("Source code on GitHub", "Código fuente en GitHub"), note: t("MIT License", "Licencia MIT") },
                  ] : []),
                  { href: DRIVE.literatureReview, label: t("Literature review", "Revisión de literatura"), note: t("What research says about civic information and participation", "Lo que dice la investigación sobre información cívica y participación") },
                  { href: DRIVE.conceptBrief, label: t("Concept brief", "Concepto del proyecto"), note: t("The original idea in two pages", "La idea original en dos páginas") },
                  { href: DRIVE.surveyMethodology, label: t("Survey methodology", "Metodología de la encuesta"), note: t("How we asked residents of the territories", "Cómo consultamos a residentes de los territorios") },
                  { href: DRIVE.pollReport, label: t("Civic information poll, Oct. 2026", "Encuesta de información cívica, oct. 2026"), note: t("What residents told us", "Lo que nos dijeron los residentes") },
                  { href: DRIVE.sources, label: t("Sources list", "Lista de fuentes"), note: t("Every feed Citizai reads", "Cada fuente que Citizai lee") },
                ].map(doc => (
                  <li key={doc.href}>
                    <a href={doc.href} target="_blank" rel="noopener noreferrer" className="citizai-wipe-link">
                      {doc.label}
                      <span className="sr-only"> {t("(opens in a new tab)", "(se abre en una pestaña nueva)")}</span>
                    </a>
                    <span>{doc.note}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="about-section about-makers about-reveal" aria-labelledby="about-makers-title">
            <div className="about-section-number" aria-hidden="true">08</div>
            <div>
              <h2 id="about-makers-title">{t("Who makes it", "Quién lo hace")}</h2>
              <p>
                {t(
                  "Citizai is a partnership between a newsroom and a design studio. The code is free under the MIT License.",
                  "Citizai es una alianza entre un medio de noticias y un estudio de diseño. El código es gratuito bajo la Licencia MIT.",
                )}
              </p>
              <div className="about-comparison">
                <section className="about-comparison-column" aria-labelledby="about-pasquines">
                  <h3 id="about-pasquines">
                    <a href="https://pasquines.us" target="_blank" rel="noopener noreferrer" className="citizai-wipe-link">Pasquines</a>
                  </h3>
                  <p>
                    {t(
                      "Territorial expertise. A nonprofit newsroom that has covered all five US territories since 2013, Pasquines knows their governments, sources and communities, and decides what Citizai covers and where it starts.",
                      "Experiencia territorial. Pasquines, un medio sin fines de lucro que cubre los cinco territorios de EE. UU. desde 2013, conoce sus gobiernos, fuentes y comunidades, y decide qué cubre Citizai y dónde comienza.",
                    )}
                  </p>
                  <a href={DONATE.pasquines} target="_blank" rel="noopener noreferrer" className="about-donate">
                    <Heart aria-hidden="true" />
                    {t("Donate to Pasquines", "Dona a Pasquines")}
                    <span className="sr-only">{t("(opens in a new tab)", "(se abre en una pestaña nueva)")}</span>
                  </a>
                </section>
                <section className="about-comparison-column" aria-labelledby="about-opsin">
                  <h3 id="about-opsin">
                    <a href="https://opsin.design" target="_blank" rel="noopener noreferrer" className="citizai-wipe-link">Opsin</a>
                  </h3>
                  <p>
                    {t(
                      "Design. Opsin designs accessible tools for civic, health and entrepreneurial organizations, and shapes how Citizai looks, reads and works for everyone who uses it.",
                      "Diseño. Opsin diseña herramientas accesibles para organizaciones cívicas, de salud y emprendedoras, y define cómo Citizai se ve, se lee y funciona para todas las personas que lo usan.",
                    )}
                  </p>
                  <a href={DONATE.opsin} target="_blank" rel="noopener noreferrer" className="about-donate">
                    <Heart aria-hidden="true" />
                    {t("Donate to Opsin", "Dona a Opsin")}
                    <span className="sr-only">{t("(opens in a new tab)", "(se abre en una pestaña nueva)")}</span>
                  </a>
                </section>
              </div>
              <h3 id="about-history" className="about-facts-title">{t("History", "Historia")}</h3>
              <dl className="about-facts" aria-labelledby="about-history">
                <div>
                  <dt>{t("Founded", "Fundado")}</dt>
                  <dd>{t("September 18, 2025", "18 de septiembre de 2025")}</dd>
                </div>
                <div>
                  <dt>{t("Founders", "Fundadores")}</dt>
                  <dd>
                    <a href="https://pasquines.us" target="_blank" rel="noopener noreferrer">Pasquines</a>,{" "}
                    <a href="https://opsin.design" target="_blank" rel="noopener noreferrer">Opsin</a>{t(" and ", " y ")}
                    <a href="https://williamjo.se" target="_blank" rel="noopener noreferrer">William-José Vélez González</a>
                  </dd>
                </div>
                <div>
                  <dt>{t("Domain", "Dominio")}</dt>
                  <dd>citiz.ai</dd>
                </div>
                <div>
                  <dt>{t("Open-source launch", "Lanzamiento de código abierto")}</dt>
                  <dd>{t("December 1, 2026 (Giving Tuesday), under the MIT License", "1 de diciembre de 2026 (Giving Tuesday), bajo la Licencia MIT")}</dd>
                </div>
                <div>
                  <dt>{t("Launch coverage", "Cobertura inicial")}</dt>
                  <dd>{t("The five US territories, plus Washington, DC, Maryland and Virginia", "Los cinco territorios de EE. UU., además de Washington, DC, Maryland y Virginia")}</dd>
                </div>
              </dl>
              <p className="about-contact">
                {t("Questions or corrections:", "Preguntas o correcciones:")}{" "}
                <a href="mailto:context@pasquines.us">context@pasquines.us</a>
              </p>
            </div>
          </section>
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
