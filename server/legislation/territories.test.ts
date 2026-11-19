import { describe, expect, it } from "vitest";
import { parseSutra, parseGuam, parseCNMI, cnmiDetails } from "../../scripts/legislation/territories";

describe("territorial official metadata parsers", () => {
  it("keeps PR nominations and progress-stage graphics out of bill statuses", () => {
    const html = `<a href="/medidas/152384">Medida: PC0001 Detalle Radicada 01/02/2025 Autor(es): Carlos J. Méndez Núñez Co-Autor(es): Gabriel Rodríguez Aguiló Título: Para enmendar los Artículos 2, 3 y 4 de la Ley 7-2019. Radicado Aprobado por la Cámara Aprobado por el Senado Ley</a>
    <a href="/medidas/153069">Medida: NM0001 Título: Nominación</a>`;
    const records = parseSutra(html, "https://sutra.oslpr.org/medidas");
    expect(records).toHaveLength(1);
    expect(records[0].status).toBe("Unknown");
    expect(records[0].title).not.toContain("Aprobado");
    expect(records[0].sponsor).toBe("Carlos J. Méndez Núñez");
    expect(records[0].sourceUrl).toBe("https://sutra.oslpr.org/medidas/152384");
  });
  it("reads Guam list metadata but never guesses a status from a tracking image", () => {
    const records = parseGuam(`<div><p><a href="/history.pdf">Bill No. 100-38 (COR)</a> <a href="/bill.pdf">AN ACT TO AMEND CHAPTER 1 OF TITLE 10, GUAM CODE ANNOTATED.</a></p>
      <p>Sponsor: Sabina Flores Perez (Introduced: 4/2/25)</p><p>Tracking:</p><img src="7-ENACTED.png"></div>`,
    "https://guamlegislature.gov/bills/");
    expect(records).toHaveLength(1);
    expect(records[0].sponsor).toBe("Sabina Flores Perez");
    expect(records[0].status).toBe("Unknown");
    expect(records[0].introduced).toBe("2025-04-02");
  });
  it("reads CNMI current action and update date verbatim from detail tables", () => {
    const records = parseCNMI(`<table><tr><td>24-01</td><td>Hofschneider</td><td>CNMI Term Pension Plan</td>
      <td><a href="leg_sts.asp?legID=19790&secID=2">Details</a></td></tr></table>`,
    "https://cnmileg.net/leglist.asp", "Senate");
    expect(records).toHaveLength(1);
    const bill = cnmiDetails(records[0], `<table><tr><td>Last Action/Location</td><td>Senate-FA</td></tr>
      <tr><td>Last Updated</td><td>2/26/2025</td></tr><tr><td>Date Introduced</td><td>1/13/2025</td></tr></table>`);
    expect(bill.status).toBe("Senate-FA");
    expect(bill.sourceUpdatedAt).toBe("2/26/2025");
    expect(bill.introduced).toBe("1/13/2025");
  });
});
