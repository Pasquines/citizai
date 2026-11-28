import { useEffect } from "react";
import { Link } from "wouter";
import citizaiIcon from "@assets/Citizai_icon_1773704198364.png";
import { rememberAuthLanguage, useAuthLanguage } from "@/components/auth/auth-language";
import { ReduceMotionControl } from "@/components/motion/ReduceMotionControl";
import { FlowDiagram, CommunitySchematic, ProductScreens, PrincipleIcon } from "@/components/about/AboutVisuals";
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
    body: ["Usable by everyone, including small newsrooms.", "Fácil de usar para todas las personas, incluso en medios pequeños."],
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

      <header className="about-header">
        <div className="about-header-inner">
          <Link href="/" className="about-brand" aria-label={t("Citizai home", "Inicio de Citizai")}>
            <img src={citizaiIcon} alt="" />
            <span>Citizai</span>
          </Link>
          <nav className="about-nav" aria-label={t("Main navigation", "Navegación principal")}>
            <Link href="/partners">{t("Partnerships", "Colaboraciones")}</Link>
            <Link href="/about" aria-current="page">{t("About", "Acerca de")}</Link>
            <div className="about-language" role="group" aria-label={t("Choose language", "Elegir idioma")}>
              <button
                type="button"
                lang="en"
                title="English"
                aria-pressed={!isEs}
                onClick={() => rememberAuthLanguage("en")}
              >
                EN
              </button>
              <button
                type="button"
                lang="es"
                title="Español"
                aria-pressed={isEs}
                onClick={() => rememberAuthLanguage("es")}
              >
                ES
              </button>
            </div>
          </nav>
        </div>
      </header>

      <main id="about-main" className="about-main" tabIndex={-1}>
        <article>
          <section className="about-intro about-reveal" aria-labelledby="about-title">
            <p className="about-eyebrow">{t("About", "Acerca de")}</p>
            <h1 id="about-title">{t("Civic life, in one calm place", "La vida cívica, en un solo lugar tranquilo")}</h1>
            <p className="about-lead">
              {t(
                "Citizai helps people keep up with everyday civic life: public meetings, legislation, road closures, and chances to comment. It works outside the noise of social media, so the information stays calm, clear, and reliable.",
                "Citizai ayuda a las personas a mantenerse al día con la vida cívica cotidiana: reuniones públicas, legislación, cierres de carreteras y oportunidades para opinar. Funciona fuera del ruido de las redes sociales para que la información sea tranquila, clara y confiable.",
              )}
            </p>
          </section>

          <FlowDiagram language={language} />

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
                <article className="about-principle shadcn-card" key={principle.title[0]}>
                  <span className="about-principle-index" aria-hidden="true">0{index + 1}</span>
                  <span className="about-principle-icon-wrap"><PrincipleIcon kind={index} /></span>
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

          <section className="about-section about-makers about-reveal" aria-labelledby="about-makers-title">
            <div className="about-section-number" aria-hidden="true">07</div>
            <div>
              <h2 id="about-makers-title">{t("Who makes it", "Quién lo hace")}</h2>
              <p>
                {t(
                  "Citizai is made by Pasquines, a nonprofit newsroom covering the US territories since 2013, with Opsin. The code is free under the MIT License.",
                  "Citizai es una creación de Pasquines, un medio sin fines de lucro que cubre los territorios de EE. UU. desde 2013, junto a Opsin. El código es gratuito bajo la Licencia MIT.",
                )}
              </p>
              {/* Add an Opsin URL here only when the team supplies the destination. */}
              <p className="about-contact">
                {t("Questions or corrections:", "Preguntas o correcciones:")}{" "}
                <a href="mailto:context@pasquines.us">context@pasquines.us</a>
              </p>
            </div>
          </section>
        </article>
      </main>

      <footer className="about-footer">
        <div className="about-footer-inner">
          <Link href="/" className="about-footer-brand" aria-label={t("Citizai home", "Inicio de Citizai")}>
            <img src={citizaiIcon} alt="" />
            <span>Citizai</span>
          </Link>
          <nav aria-label={t("Footer navigation", "Navegación del pie de página")}>
            <Link href="/partners">{t("Partnerships", "Colaboraciones")}</Link>
            <Link href="/about">{t("About", "Acerca de")}</Link>
          </nav>
          <ReduceMotionControl compact />
        </div>
      </footer>
    </div>
  );
}
