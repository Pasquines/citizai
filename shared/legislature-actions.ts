// Where a reader can act on a bill, per legislature. Every link is an official
// page that was opened and checked (Dec. 2, 2026); nothing here is generated.
// "lawmakers" pages list members or find yours; "takePart" pages explain the
// legislature's own way to testify or comment. No entry means no verified page.

export type ActionLink = { url: string; en: string; es: string };
export type LegislatureActions = { lawmakers: ActionLink[]; takePart?: ActionLink };

export const LEGISLATURE_ACTIONS: Record<string, LegislatureActions> = {
  us: {
    lawmakers: [{ url: "https://www.congress.gov/members/find-your-member", en: "Find your members of Congress", es: "Busca a tus miembros del Congreso" }],
  },
  dc: {
    lawmakers: [{ url: "https://dccouncil.gov/councilmembers/", en: "DC councilmembers", es: "Miembros del Concejo de DC" }],
    takePart: { url: "https://dccouncil.gov/how-to-testify-before-the-council/", en: "How to testify before the Council", es: "Cómo testificar ante el Concejo" },
  },
  pr: {
    lawmakers: [
      { url: "https://senado.pr.gov/senadores", en: "Senators", es: "Senadores" },
      { url: "https://www.camara.pr.gov/representante/", en: "Representatives", es: "Representantes" },
    ],
  },
  vi: {
    lawmakers: [
      { url: "https://legvi.org/legislature/36th/", en: "Senators", es: "Senadores" },
      { url: "https://legvi.org/contact/", en: "Contact the Legislature", es: "Contactar a la Legislatura" },
    ],
  },
  gu: {
    lawmakers: [{ url: "https://guamlegislature.gov/senators-2/", en: "Senators", es: "Senadores" }],
  },
  mp: {
    lawmakers: [
      { url: "https://cnmileg.net/members.asp?secID=1&legsID=24", en: "Representatives", es: "Representantes" },
      { url: "https://cnmileg.net/members.asp?secID=2&legsID=24", en: "Senators", es: "Senadores" },
    ],
  },
  md: {
    lawmakers: [{ url: "https://mgaleg.maryland.gov/mgawebsite/Members/District", en: "Find your legislators", es: "Busca a tus legisladores" }],
    takePart: { url: "https://mgaleg.maryland.gov/mgawebsite/MyMGATracking/WitnessSignup", en: "Sign up to testify (MyMGA account)", es: "Inscríbete para testificar (cuenta MyMGA)" },
  },
  va: {
    lawmakers: [{ url: "https://whosmy.vga.virginia.gov/", en: "Who's my legislator", es: "Quién es mi legislador" }],
    takePart: { url: "https://vga.virginia.gov/engage/participation-public-comment/", en: "How to take part", es: "Cómo participar" },
  },
};

export function legislatureActions(jurisdiction: string | null | undefined): LegislatureActions | null {
  return (jurisdiction && LEGISLATURE_ACTIONS[jurisdiction.toLowerCase()]) || null;
}

/** "U.S. Congress" → "us"; "PR" → "pr". Matches the chamber labels the updates route sends. */
export function jurisdictionFromChamber(chamber: string): string {
  return /congress/i.test(chamber) ? "us" : chamber.trim().toLowerCase();
}
