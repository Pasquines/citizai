// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  SOURCES, clearLocalGovernmentCache, decodeCfEmail, decodeHtml, englishDate, fold, latestLegislature, myLocalGovernment,
  parseCamara, parseCeeMayors, parseGuamLegislatureEvents, parseLegviEvents, parseLegviProfile, parseMcogDirectory,
  parseOpenGovMeetings, parseSenadoCalendar, parseSenadoList, senadoProfile, spanishDate, todayIn,
  camaraParty, partyBadge, PR_MAYOR_CHANGES,
  parseCnmilegMembers, cnmilegCurrent, parseCnmilegUpcoming, parseCnmilegEvent, cnmiParty, CNMI_MAYORS,
  parseAsFono, asHouseDistrict,
} from "./local-government";

// Markup trimmed from the live pages on Dec. 9, 2026.
const camara = `<a href="https://www.camara.pr.gov/team/carlos-johnny-mendez-nunez/"><img></a><div><h2 class="elementor-heading-title">Carlos &#8216;Johnny&#8217; Méndez Núñez</h2></div><div><h4 class="elementor-heading-title">Presidente</h4></div>
<div><p>Distrito:&nbsp;</p></div><div> 36 &#8211; Culebra, Vieques, Río Grande, Fajardo, Ceiba y Luquillo </div><div> cmendez@camara.pr.gov </div><div> (787) 622-4998 </div>
<div><h2 class="elementor-heading-title">Eddie Charbonier Chinea</h2></div><div><p>Distrito:&nbsp;</p></div><div> 1- San Juan </div><div> echarbonier@camara.pr.gov </div><div> (787) 725-9169 </div>
<div><h2 class="elementor-heading-title">Jorge Navarro Suárez</h2></div><div><p>Distrito:&nbsp;</p></div><div> 5 &#8211; Aguas Buenas, San Juan y Guaynabo </div><div> jnavarro@camara.pr.gov </div><div> 787-724-4464 </div>
<a href="https://www.camara.pr.gov/team/angel-a-fourquet-cordero/"><img></a><div><h2 class="elementor-heading-title">Ángel A. Fourquet Cordero</h2></div><div><p>Distrito:&nbsp;</p></div><div> 24 &#8211; Ponce </div><div> afourquet@camara.pr.gov </div><div> 787-725-4431 </div>
<div><h2 class="elementor-heading-title">Ensol A. Rodríguez Torres</h2></div><div><p>Distrito:&nbsp;</p></div><div> 23 &#8211; Ponce, Yauco, Peñuelas, Guayanilla y Adjuntas </div><div> enrodriguez@camara.pr.gov </div><div> 787-722-3539 </div>
<div><h2 class="elementor-heading-title">Gabriel Rodríguez Aguiló</h2></div><div><p>Distrito:&nbsp;</p></div><div> Acumulación </div><div> 787-725-2727 </div>
<div><h2 class="elementor-heading-title">Ángel A. Fourquet Cordero</h2></div><div><p>Distrito:&nbsp;</p></div><div> 24 &#8211; Ponce </div><div> afourquet@camara.pr.gov </div><div> 787-725-4431 </div>`;

const senadoList = `<div class="module senadores-lista "><a class="row liderato" href="/hon-thomas-rivera-schatz"><div><h3>Hon. Thomas Rivera Schatz</h3><p>Presidente</p></div></a>
<a class="row" href="/hon-marially-gonz-lez-huertas"><div><h3>Hon. Marially González Huertas</h3><p>Portavoz Alterna</p><p style="color: #106cb6;">Partido Popular Democrático</p></div></a>
<a class="row" href="/jamie-barlucea-rodríguez"><div><h3>Hon. Jamie Barlucea Rodríguez</h3><p style="color: #106cb6;">Partido Nuevo Progresista</p></div></a>
<a class="row" href="/brenda-pérez-soto"><div><h3>Hon. Brenda Pérez Soto</h3><p style="color: #106cb6;">Partido Nuevo Progresista</p></div></a>
<a class="row" href="/hon-eliezer-molina-pérez"><div><h3>Hon. Eliezer Molina Pérez</h3><p style="color: #106cb6;">Independiente</p></div></a></div>`;
const senadoProfileHtml = (lead: string, district: string, email: string) => `<div class="nfo"><h1>${lead} Partido Nuevo Progresista</h1><a>Prensa y Comunicaciones</a>
<div class="nfo-item"><span>787-724-2030</span></div><div class="nfo-item"><span>${email}</span></div></div>
<div class="col-md-8 text-left"><h3>${district}</h3> <h3>Partido Nuevo Progrsista</h3><p>Biograf&iacute;a</p></div>`;
const senadoProfiles: Record<string, string> = {
  "/hon-thomas-rivera-schatz": senadoProfileHtml("Senador Por Acumulación", "Senador por Acumulaci&oacute;n", "trivera@senado.pr.gov"),
  "/hon-marially-gonz-lez-huertas": senadoProfileHtml("Senadora Por Distrito", "Senadora Distrito de Ponce", "magonzalez@senado.pr.gov"),
  "/jamie-barlucea-rodr%C3%ADguez": senadoProfileHtml("Senador Por Distrito", "Senador por el Distrito de Ponce", "jbarlucea@senado.pr.gov"),
  "/brenda-p%C3%A9rez-soto": senadoProfileHtml("Senadora Por Distrito", "Senadora por el Distrito de Arecibo", "bperez@senado.pr.gv"),
  "/hon-eliezer-molina-p%C3%A9rez": senadoProfileHtml("Senador Por Acumulación", "Senador por Acumulaci&oacute;n", "emolina@senado.pr.gov"),
};
const senadoHome = `<div class="module calendario_legislativo "><a class="cl_item it0 animate" href="/calendariolegislativo?id=737" title="Vista Pública, Resolución del Senado 107"> <div class="cl_hdr" style="x">Vista Pública, Resolución del Senado 107</div> <div class="cl_date">Lunes, 14 de diciembre de 2026</div> <div class="cl_info"> 10:00 AM : Vista Pública <div>Comisión de Salud</div> </div> </a>
<a class="cl_item it1 animate" href="/calendariolegislativo?id=700" title="Old"> <div class="cl_hdr">Vista Pública, Proyecto del Senado 1</div> <div class="cl_date">Martes, 1 de diciembre de 2026</div> <div class="cl_info"> 2:00 PM : Vista Pública <div>Comisión de Hacienda</div> </div> </a></div>`;
const ceeXml = `<?xml version="1.0" encoding="ISO-8859-1"?><default_list><date>Feb 11 2025 12:12PM</date>
<group> <name><description><es>Ponce</es></description></name><option><name><es>Marlese  Sifre</es></name><pe><es>PARTIDO POPULAR DEMOCRÁTICO</es></pe><peini><es>PPD</es></peini><pecolor>#EB1B24</pecolor><votes>30000</votes></option><option><name><es>Someone Else</es></name><pe><es>PARTIDO NUEVO PROGRESISTA</es></pe><peini><es>PNP</es></peini><pecolor>#0000FF</pecolor><votes>20000</votes></option></group>
<group> <name><description><es>Mayagüez</es></description></name><option><name><es>Jorge Luis Ramos Ruiz</es></name><pe><es>PARTIDO POPULAR DEMOCRÁTICO</es></pe><peini><es>PPD</es></peini><pecolor>#EB1B24</pecolor><votes>15000</votes></option></group>
<group> <name><description><es>Dorado</es></description></name><option><name><es>Carlos A. López Rivera</es></name><pe><es>PARTIDO POPULAR DEMOCRÁTICO</es></pe><peini><es>PPD</es></peini><pecolor>#EB1B24</pecolor><votes>9000</votes></option></group>
<group> <name><description><es>Tied</es></description></name><option><name><es>A</es></name><pe><es>X</es></pe><votes>10</votes></option><option><name><es>B</es></name><pe><es>Y</es></pe><votes>10</votes></option></group>
</default_list>`;

const mcogArticle = (name: string, role: string, village: string, email: string, tel: string) => `<article class="type-post"><div class="mobileview"> <h2 class="post-title"> <a href="/honorable-x">Honorable ${name}</a></h2> <div class="post-meta-item"><em>${role}</em></div> <div class="post-meta"> Municipality of ${village} </div> <div class="post-excerpt"> <ul class="mayor-comn"> <li><span><i class="fa fa-envelope"> <label>Email: </label>&nbsp;</i></span> <a href="mailto:${email}"><u>${email}</u></a></li> <li><span><i class="fa fa-phone"> <label>Tel: </label>&nbsp;</i></span> ${tel}</li> </ul></div></div></article>`;
const mcog = [
  mcogArticle("Peter John Benavente", "Mayor", "Dededo", "peter.benavente@mcog.guam.gov", "(671) 632-5019"),
  mcogArticle("Peter John Benavente", "Mayor", "Dededo", "peter.benavente@mcog.guam.gov", "(671) 632-5019"),
  mcogArticle("Ann S. San Agustin Leon Guerrero", "Vice Mayor", "Dededo", "ann.leonguerrero@mcog.guam.gov", "(671) 632-5019"),
  mcogArticle("Kevin J.T. Susuico", "Mayor", "Hågat", "kevin.susuico@mcog.guam.gov", "(671) 565-2524"),
  mcogArticle("Michael Thomas Cruz Gumataotao", "Mayor", "Hagåtña", "m.gumataotao@mcog.guam.gov", "(671) 477-8251"),
  mcogArticle("Frankie A. Salas", "Mayor", "Asan-Maina", "frankie.salas@mcog.guam.gov", "(671) 472-6581"),
].join("\n");
const openGovRow = (title: string, village: string, status: string, date: string) => `<tr class="odd"> <td class="meeting_name"><a href="#myModal"><strong>${title}</strong></a></td> <td> MPC Regular Monthly Meeting </td> <td> Per Agenda </td> <td>${village}</td> <td> <b>${status}</b> </td> <td>${date}</td> <td>05:00 PM ChST (Guam time)</td> <td>Dededo Senior Citizen Center <br> <a href="#myModal"><u> &gt; More info</u></a> </td> <td>In-person</td> <td></td></tr>`;
const openGov = `<table><thead><tr><th>Meeting Title</th></tr></thead><tbody>${openGovRow("Dededo Municipal Planning Council Public Hearing", "Dededo", "Upcoming", "January 13, 2027")}${openGovRow("Dededo Municipal Planning Council Regular Monthly Meeting", "Dededo", "Passed", "April 08, 2026")}</tbody></table>`;
const simcal = (title: string, start: string, where: string) => `<li class="simcal-event simcal-event-has-location" itemscope itemtype="http://schema.org/Event"> <div class="simcal-event-details"><p><strong><span class="simcal-event-title" itemprop="name">${title}</span></strong></p> <p><span class="simcal-event-start simcal-event-start-date" itemprop="startDate" content="${start}">x</span>&nbsp;&nbsp;<span class="simcal-event-start simcal-event-start-time" data-event-format="g:i A" itemprop="startDate" content="${start}">2:00 PM</span><br /> <span class="simcal-event-address simcal-event-start-location" itemprop="location"><meta itemprop="name" content="${where}" /></span></p></div> </li>`;
const guamHome = `<dl class="simcal-events-list-container">${[
  simcal("Presentation of Certificate No. 497-38 (LS) - Senator Jesse Lujan", "2026-12-09T16:00:00+10:00", "Public Hearing Room"),
  simcal("RECONVENE Public Hearing on Monday, December 14, 2026 at 2:00 p.m. -Senator Telo T. Taitague", "2026-12-14T14:00:00+10:00", "uam Congress Building, Public Hearing Room"),
  simcal("Session-Governor Lou Leon Guerrero&#8217;s Final Address to the People of Guam -Speaker Frank F. Blas Jr.", "2026-12-15T09:00:00+10:00", "Session Hall"),
].join("")}</dl>`;

const legviProfile = (name: string, district: string, cf: string, tel: string) => `<html><head><title>Senator ${name} 36th - Legislature of the United States Virgin Islands</title></head><body>
<div class="et_pb_text_inner"><p><b>District: </b>${district}</p></div><div class="et_pb_blurb_description">E-mail: <a href="/cdn-cgi/l/email-protection#x"><span class="__cf_email__" data-cfemail="${cf}">[email&#160;protected]</span></a></div>
<div class="et_pb_blurb_description">Telephone: ${tel}</div></body></html>`;
// "senatorbolques@legvi.org", as Cloudflare encoded it on the live page.
const BOLQUES_CF = "94e7f1faf5e0fbe6f6fbf8e5e1f1e7d4f8f1f3e2fdbafbe6f3";
const cfEncode = (email: string, key = 0x42) => key.toString(16).padStart(2, "0") + [...email].map(c => (c.charCodeAt(0) ^ key).toString(16).padStart(2, "0")).join("");
const legviHome = `<a href="https://legvi.org/legislature/35th/">35th</a><a href="https://legvi.org/legislature/36th/">ALL SENATORS</a>`;
const legviList = ["kenneth-l-gittens", "kurt-a-vialet", "milton-e-potter", "angel-l-bolques-jr"].map(s => `<a href="https://legvi.org/senator/senator-${s}-36th/">x</a>`).join("");
const legviProfiles: Record<string, string> = {
  "https://legvi.org/senator/senator-kenneth-l-gittens-36th/": legviProfile("Kenneth L Gittens", "St. Croix", cfEncode("senatorgittens@legvi.org"), "(340)-712-2243"),
  "https://legvi.org/senator/senator-kurt-a-vialet-36th/": legviProfile("Kurt A Vialet", "St. Croix", cfEncode("senatorkurtvialet@legvi.org"), "(340)-712-2256"),
  "https://legvi.org/senator/senator-milton-e-potter-36th/": legviProfile("Milton E Potter", "St. Thomas - St. John", cfEncode("mpotter@legvi.org"), "(340)-693-3519"),
  "https://legvi.org/senator/senator-angel-l-bolques-jr-36th/": legviProfile("Angel L Bolques Jr.", "At Large", BOLQUES_CF, "(340)-693-3571"),
};
const legviRss = `<rss><channel><item><title>CONSTITUENT MEETINGS AND OFFICE WORK</title><link>https://legvi.org/events/constituent-meetings-and-office-work-161/</link><mec:startDate>2026-12-10</mec:startDate><mec:startHour>8:00 am</mec:startHour></item>
<item><title>REGULAR SESSION</title><link>https://legvi.org/events/regular-session-20/</link><mec:startDate>2026-12-21</mec:startDate><mec:startHour>10:00 am</mec:startHour></item>
<item><title>Committee on Rules and Judiciary</title><link>https://legvi.org/events/rules-75/</link><mec:startDate>2026-12-01</mec:startDate><mec:startHour>10:00 am</mec:startHour></item></channel></rss>`;

const census = (layers: Record<string, Record<string, unknown>>) => ({ result: { geographies: Object.fromEntries(Object.entries(layers).map(([k, v]) => [k, [v]])) } });
const ponce = census({
  "Counties": { NAME: "Ponce Municipio", BASENAME: "Ponce" },
  "2026 State Legislative Districts - Upper": { NAME: "State Senate District 5", BASENAME: "5" },
  "2026 State Legislative Districts - Lower": { NAME: "State House District 24", BASENAME: "24" },
});

function fakeFetch(routes: Record<string, unknown>) {
  return vi.fn(async (input: string) => {
    const url = String(input);
    const key = Object.keys(routes).sort((a, b) => b.length - a.length).find(prefix => url.startsWith(prefix));
    if (!key) return new Response("not found", { status: 404 });
    const body = routes[key];
    if (body instanceof Response) return body.clone();
    return new Response(typeof body === "string" ? body : JSON.stringify(body));
  });
}
const geocoder = (lat: number, lon: number) => ({ results: [{ name: "x", latitude: lat, longitude: lon }] });
const now = new Date("2026-12-09T15:00:00Z");

// cnmileg.net and americansamoa.gov markup, trimmed from the live pages on Dec. 26, 2026.
const cnmiMember = (id: number, name: string, role: string, note: string, phone: string, sec: 1 | 2) => `<tr>
<td valign="top"><img src="images/members/thumbs/${id}.jpg" /></td>
<td>
    <h4>${name}</h4>
    <h5>\t${role}</h5>
    <p class="note">${note}</p>
    <p>
    Phone: ${phone}
    <br />
    Fax: N/A
    <br />
    <a href="javascript:;" onclick="MM_openBrWindow('members_dtl.asp?mbrID=${id}&amp;secID=${sec}&amp;legsID=24','','scrollbars=yes,width=500,height=700')">More information
    </a><br />
    <a href="members_contact.asp?mbrID=${id}&amp;secID=${sec}">Contact via email
    </a></p>
    </td>
        </tr>`;
const cnmiHouseChamber = `<a href="house.asp?legsID=24">House of Representatives,  24th NMC Legislature</a><a href="members.asp?secID=1&amp;legsID=24">Members</a>`;
const cnmiSenateChamber = `<a href="senate.asp?legsID=24">Senate, 24th NMC Legislature</a><a href="members.asp?secID=2&amp;legsID=24">Members</a>`;
const cnmiHouse = `<table id="mbrtbl">${[
  cnmiMember(657, "Edmund&nbsp;Sablan&nbsp;Villagomez", "Speaker", "Independent,&nbsp;Election District 3", "(670) 664-8971/2", 1),
  cnmiMember(653, "Marissa&nbsp;Renee&nbsp;Flores", "Floor Leader", "Independent,&nbsp;Election District 3", "(670) 664-664-8830", 1),
  cnmiMember(660, "Blas Jonathan &nbsp;Tenorio&nbsp;Attao", "Representative", "Idependent,&nbsp;Election District 3", "(670) 664-8806", 1),
  cnmiMember(645, "Diego Vincent&nbsp;Fejeran&nbsp;Camacho", "Vice Speaker", "Democrat,&nbsp;Election District 1", "(670) 664-8890", 1),
  cnmiMember(670, "Patrick &nbsp;Hofschneider&nbsp;San Nicolas", "Representative", "Republican,&nbsp;Election District 6", "(670) 664-8881", 1),
  cnmiMember(671, "Julie Marie&nbsp;Atalig&nbsp;Ogo", "Representative", "Independent,&nbsp;Election District 7", "(670) 664-8888", 1),
].join("")}</table>`;
const cnmiSenate = `<table id="mbrtbl">${[
  cnmiMember(700, "Karl&nbsp;Rosario&nbsp;King-Nabors", "President", "Republican,&nbsp;Tinian", "(670) 664-8858", 2),
  cnmiMember(701, "Corina&nbsp;Lorraine&nbsp;Magofna", "Vice President", "Independent,&nbsp;Third Senatorial District", "(670) 664-8812", 2),
  cnmiMember(702, "Celina&nbsp;Roberto&nbsp;Babauta", "Senator", "Democrat,&nbsp;Third Senatorial District", "(670) 664-8868", 2),
  cnmiMember(703, "Paul&nbsp;Atalig&nbsp;Manglona", "Senator", "Independent,&nbsp;First Senatorial District`", "(670) 664-8858", 2),
].join("")}</table>`;
const cnmiHome = `<div id="calhome">
<h1>Upcoming Events</h1>
<ul>
    <li><a href="javascript:;" onclick="MM_openBrWindow('calendar_event.asp?calID=9496','','scrollbars=yes,width=400,height=400')">December 29, 2026: Senate Sixth Day, Fourth Regular Session [SINE DIE]</a></li>
</ul>
<p class="note"><a href="calendar.asp">See complete calendar of events</a></p>
</div>`;
const cnmiEvent = `<body>
<div id="maintxt">
<h3>Calendar Event</h3>
<h4>12/29/2026</h4>
<h5>Senate Sixth Day, Fourth Regular Session [SINE DIE]</h5>
<p>Time: 9:30 a.m.</p>

<p>Location: Senate Chamber at the Vice Speaker Jesus P. Mafnas Memorial Building, Capitol Hill, Saipan.</p>
<p class="note">Last updated  12/23/2026 by Admin Support&nbsp;Staff</p>
</div>
</body>`;
const cnmiRoutes = (place: Record<string, Record<string, unknown>>) => ({
  "https://geocoding-api.open-meteo.com": geocoder(15.2, 145.7),
  "https://geocoding.geo.census.gov": census(place),
  [SOURCES.cnmilegHouse]: cnmiHouseChamber,
  [SOURCES.cnmilegSenate]: cnmiSenateChamber,
  "https://www.cnmileg.net/members.asp?secID=1&legsID=24": cnmiHouse,
  "https://www.cnmileg.net/members.asp?secID=2&legsID=24": cnmiSenate,
  "https://www.cnmileg.net/calendar_event.asp?calID=9496": cnmiEvent,
  [SOURCES.cnmileg]: cnmiHome,
});

const wixLine = (text: string) => `<p class="font_8 wixui-rich-text__text" style="font-size:16px;"><span class="wixui-rich-text__text"><span style="font-weight:bold;" class="wixui-rich-text__text">${text}</span></span></p>\n`;
const asFono = [
  wixLine("Contact:&nbsp;"), wixLine("Senate: (684) 633-4565&nbsp; &nbsp;"), wixLine("House of Representatives: (684) 633-5763"),
  wixLine("<span style=\"text-decoration:underline;\">SENATE</span>"),
  wixLine("Honorable Tuaolo M. Fruean, President - District #6: Maoputasi 2"),
  wixLine("Honorable Tuialu&#39;ulu&#39;u Vaimili Tuialu&#39;ulu&#39;u &ndash; District #1: Manu&rsquo;a (Ta&#39;u)&nbsp;"),
  wixLine("Honorable Ponausuia Luce Ponausuia - District #6: Maoputasi 1"),
  wixLine("Honorable Fano Frank M. Shimasaki - District #6: Maoputasi 3"),
  wixLine("Honorable Magalei Logovii - District #8: Tualauta 1"),
  wixLine("&#8203;"),
  wixLine("HOUSE OF REPRESENTATIVES"),
  wixLine("Savali Talavou Ale, Speaker - Alataua"),
  wixLine("Fetu Fetui Jr. - Manu&rsquo;a"),
  wixLine("Tiaoalii Fauagiga Sai &ndash; Manu&rsquo;a"),
  wixLine("Luaitaua Gene Pan &ndash; Sua #1"),
  wixLine("Vailoata Eteuati Amituana&#39;i - Maoputasi 1"),
  wixLine("Trude Gasetotolemasina Ledoux -Sunia - Maoputasi 3"),
  wixLine("Tapai Alailepule Benjamin Vaivao - Maoputasi 4"),
  wixLine("Ben Vaomu Sauvao - Tualauta"),
  wixLine("Larry Simou Sanitoa - Tualauta"),
  wixLine("Ape Mike Asifoa - Aitulagi"),
  wixLine("Su&#39;a Alexander Eli Jennings - Swains Island"),
  wixLine("2021 ARPA Child Tax Credit FAQ&#39;s"), wixLine("Budget - FY2027"),
].join("");
const asRoutes = (place: Record<string, Record<string, unknown>>) => ({
  "https://geocoding-api.open-meteo.com": geocoder(-14.28, -170.7),
  "https://geocoding.geo.census.gov": census(place),
  [SOURCES.asFono]: asFono,
});


beforeEach(() => clearLocalGovernmentCache());

describe("helpers", () => {
  it("decodes entities and folds accents and primes", () => {
    expect(decodeHtml("Ram&oacute;n &#8211; &#x27;x&#x27; &amp; Pe&ntilde;a")).toBe("Ramón – 'x' & Peña");
    expect(fold("Talo′fo′fo′")).toBe(fold("Talo'fo'fo"));
    expect(fold("Mayagüez")).toBe("mayaguez");
  });
  it("reads Spanish and English dates", () => {
    expect(spanishDate("Lunes, 14 de diciembre de 2026")).toBe("2026-12-14");
    expect(spanishDate("Martes, 1 de septiembre de 2026")).toBe("2026-09-01");
    expect(englishDate("April 08, 2026")).toBe("2026-04-08");
    expect(spanishDate("mañana")).toBeNull();
  });
  it("uses each territory's own date", () => {
    expect(todayIn("gu", new Date("2026-12-09T15:00:00Z"))).toBe("2026-12-10");
    expect(todayIn("pr", new Date("2026-12-10T02:00:00Z"))).toBe("2026-12-09");
  });
});

describe("Puerto Rico parsers", () => {
  it("reads House members, districts and contacts, once each", () => {
    const reps = parseCamara(camara);
    expect(reps).toHaveLength(6);
    expect(reps[0]).toEqual({ name: "Carlos ‘Johnny’ Méndez Núñez", role: "Presidente", district: 36, area: "36 – Culebra, Vieques, Río Grande, Fajardo, Ceiba y Luquillo", email: "cmendez@camara.pr.gov", phone: "(787) 622-4998", profile: "https://www.camara.pr.gov/team/carlos-johnny-mendez-nunez/" });
    expect(reps.find(r => r.name === "Eddie Charbonier Chinea")?.profile).toBeNull();
    expect(reps.find(r => r.name === "Eddie Charbonier Chinea")?.district).toBe(1);
    expect(reps.find(r => r.name === "Gabriel Rodríguez Aguiló")).toMatchObject({ district: null, area: "Acumulación", email: null, phone: "787-725-2727" });
  });
  it("reads the senator list and each profile's district", () => {
    expect(parseSenadoList(senadoList).map(s => [s.name, s.party])).toEqual([
      ["Thomas Rivera Schatz", null], ["Marially González Huertas", "Partido Popular Democrático"], ["Jamie Barlucea Rodríguez", "Partido Nuevo Progresista"],
      ["Brenda Pérez Soto", "Partido Nuevo Progresista"], ["Eliezer Molina Pérez", "Independiente"],
    ]);
    expect(senadoProfile(senadoProfiles["/hon-marially-gonz-lez-huertas"])).toEqual({ district: 5, email: "magonzalez@senado.pr.gov" });
    expect(senadoProfile(senadoProfiles["/hon-thomas-rivera-schatz"])).toEqual({ district: "at-large", email: "trivera@senado.pr.gov" });
    // A mistyped address on the profile is left out rather than corrected.
    expect(senadoProfile(senadoProfiles["/brenda-p%C3%A9rez-soto"])).toEqual({ district: 3, email: null });
  });
  it("takes the most-voted mayoral candidate per municipality, and skips ties", () => {
    const { updated, byMunicipality, parties } = parseCeeMayors(ceeXml);
    expect(updated).toBe("Feb 11 2025 12:12PM");
    expect(parties).toEqual([
      { name: "PARTIDO POPULAR DEMOCRÁTICO", short: "PPD", color: "#EB1B24" },
      { name: "PARTIDO NUEVO PROGRESISTA", short: "PNP", color: "#0000FF" },
    ]);
    expect(byMunicipality.get("ponce")).toEqual({ name: "Marlese Sifre", party: "PARTIDO POPULAR DEMOCRÁTICO" });
    expect(byMunicipality.get("mayaguez")?.name).toBe("Jorge Luis Ramos Ruiz");
    expect(byMunicipality.has("tied")).toBe(false);
  });
  it("matches parties by name or initials, with CEE's colors", () => {
    const { parties } = parseCeeMayors(ceeXml);
    expect(partyBadge("Partido Popular Democrático", parties)).toEqual({ short: "PPD", name: "PARTIDO POPULAR DEMOCRÁTICO", color: "#EB1B24" });
    expect(partyBadge("PNP", parties)?.color).toBe("#0000FF");
    expect(partyBadge("Independiente", parties)).toEqual({ short: "IND", name: "Independiente", color: null });
    expect(partyBadge("Partido Desconocido", parties)).toBeNull();
    expect(camaraParty("<p>Distrito: 24 - Ponce</p><p>Partido: PPD</p><p>Correo electrónico</p>")).toBe("PPD");
  });
  it("lists each mayoral change with a source", () => {
    expect(PR_MAYOR_CHANGES.map(c => c.municipality)).toEqual(["Gurabo", "Dorado", "Cataño"]);
    for (const c of PR_MAYOR_CHANGES) expect(c.source.url).toMatch(/^https:\/\//);
  });
  it("reads the Senate's legislative calendar", () => {
    expect(parseSenadoCalendar(senadoHome)[0]).toEqual({
      title: "Vista Pública, Resolución del Senado 107", date: "2026-12-14", time: "10:00 AM", where: "Comisión de Salud", url: "https://senado.pr.gov/calendariolegislativo?id=737",
    });
  });
});

describe("Guam parsers", () => {
  it("reads mayors and vice mayors once each", () => {
    const people = parseMcogDirectory(mcog);
    expect(people).toHaveLength(5);
    expect(people[0]).toEqual({ name: "Peter John Benavente", role: "Mayor", village: "Dededo", email: "peter.benavente@mcog.guam.gov", phone: "(671) 632-5019", url: "https://mcog.guam.gov/honorable-x" });
  });
  it("reads village meetings", () => {
    const rows = parseOpenGovMeetings(openGov, "https://go.opengovguam.com/meetings_list/mcog?district_mcog=Dededo");
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ title: "Dededo Municipal Planning Council Public Hearing", date: "2027-01-13", time: "05:00 PM ChST (Guam time)", where: "Dededo Senior Citizen Center", village: "Dededo" });
  });
  it("keeps the Legislature's hearings and sessions, not ceremonies", () => {
    expect(parseGuamLegislatureEvents(guamHome).map(e => [e.date, e.title.slice(0, 20), e.where])).toEqual([
      ["2026-12-14", "RECONVENE Public Hea", "uam Congress Building, Public Hearing Room"],
      ["2026-12-15", "Session-Governor Lou", "Session Hall"],
    ]);
  });
});

describe("Virgin Islands parsers", () => {
  it("decodes Cloudflare-protected emails", () => {
    expect(decodeCfEmail(BOLQUES_CF)).toBe("senatorbolques@legvi.org");
  });
  it("finds the current Legislature", () => {
    expect(latestLegislature(legviHome)).toBe("https://legvi.org/legislature/36th/");
  });
  it("reads a senator's profile", () => {
    const url = "https://legvi.org/senator/senator-angel-l-bolques-jr-36th/";
    expect(parseLegviProfile(legviProfiles[url], url)).toEqual({ name: "Angel L Bolques Jr", district: "At Large", email: "senatorbolques@legvi.org", phone: "(340)-693-3571", url });
  });
  it("leaves out senators' office hours from the calendar", () => {
    expect(parseLegviEvents(legviRss).map(e => e.title)).toEqual(["REGULAR SESSION", "Committee on Rules and Judiciary"]);
  });
});

describe("Northern Mariana Islands parsers", () => {
  it("reads members, their party and district, and only clean phone numbers", () => {
    const house = parseCnmilegMembers(cnmiHouse);
    expect(house).toHaveLength(6);
    expect(house[0]).toEqual({ name: "Edmund Sablan Villagomez", role: "Speaker", party: "Independent", district: "Election District 3",
      phone: "(670) 664-8971", url: "https://www.cnmileg.net/members_dtl.asp?mbrID=657&secID=1&legsID=24" });
    expect(house[1].phone).toBeNull();
    expect(house[2].name).toBe("Blas Jonathan Tenorio Attao");
    expect(parseCnmilegMembers(cnmiSenate).map(m => m.district)).toEqual(["Tinian", "Third Senatorial District", "Third Senatorial District", "First Senatorial District"]);
  });
  it("finds the current Legislature's members page", () => {
    expect(cnmilegCurrent(cnmiHouseChamber, 1)).toEqual({ url: "https://www.cnmileg.net/members.asp?secID=1&legsID=24", legislature: "24th" });
    expect(cnmilegCurrent(cnmiSenateChamber, 1)).toBeNull();
  });
  it("reads upcoming events and each event's time and place", () => {
    expect(parseCnmilegUpcoming(cnmiHome)).toEqual(["9496"]);
    expect(parseCnmilegEvent(cnmiEvent, "https://www.cnmileg.net/calendar_event.asp?calID=9496")).toEqual({
      title: "Senate Sixth Day, Fourth Regular Session [SINE DIE]", date: "2026-12-29", time: "9:30 a.m.",
      where: "Senate Chamber at the Vice Speaker Jesus P. Mafnas Memorial Building, Capitol Hill, Saipan",
      url: "https://www.cnmileg.net/calendar_event.asp?calID=9496",
    });
  });
  it("badges parties, including the site's misspellings", () => {
    expect(["Republican", "Democrat", "Independent", "Idependent", "Indepenent", "Non-Partisan"].map(p => cnmiParty(p)?.short ?? null))
      .toEqual(["R", "D", "I", "I", "I", null]);
  });
  it("has a mayor for each island group, each with a source", () => {
    expect(Object.keys(CNMI_MAYORS)).toEqual(["Saipan", "Tinian", "Rota", "Northern Islands"]);
    for (const m of Object.values(CNMI_MAYORS)) expect(m.elected.source.url).toBe(SOURCES.cnmiResults2026);
  });
});

describe("American Samoa parsers", () => {
  it("reads the Senate and House lists and the office phones", () => {
    const fono = parseAsFono(asFono);
    expect(fono.phones).toEqual({ senate: "(684) 633-4565", house: "(684) 633-5763" });
    expect(fono.senate[0]).toEqual({ name: "Tuaolo M. Fruean", role: "President", seat: "Maoputasi 2", district: 6 });
    expect(fono.senate[1]).toMatchObject({ name: "Tuialu'ulu'u Vaimili Tuialu'ulu'u", district: 1 });
    expect(fono.house[0]).toEqual({ name: "Savali Talavou Ale", role: "Speaker", seat: "Alataua", district: null });
    expect(fono.house.find(m => m.seat === "Maoputasi 3")?.name).toBe("Trude Gasetotolemasina Ledoux -Sunia");
    expect(fono.house).toHaveLength(11);
  });
  it("places villages in House districts by the district law", () => {
    expect(asHouseDistrict("Ma'oputasi", "Pago Pago")).toBe(9);
    expect(asHouseDistrict("Ma'oputasi", "Atu'u")).toBe(10);
    expect(asHouseDistrict("Sua", "Masefau")).toBe(6);
    expect(asHouseDistrict("Tualauta", "Tafuna")).toBe(15);
    expect(asHouseDistrict("Ta'u", "Si'ufaga")).toBe(1);
    expect(asHouseDistrict("Ma'oputasi", "Anua")).toBeNull();
  });
});

describe("myLocalGovernment", () => {
  it("skips readers outside the territories", async () => {
    expect(await myLocalGovernment({ location: "Washington, DC" }, fakeFetch({}) as any, now)).toEqual({ status: "not-territory" });
  });

  it("asks for a town when there's no place to look up", async () => {
    expect(await myLocalGovernment({ location: "Puerto Rico" }, fakeFetch({}) as any, now)).toEqual({ status: "needs-place", territory: "pr" });
  });

  it("Puerto Rico: mayor, district senators and representative, hearings", async () => {
    const routes: Record<string, unknown> = {
      "https://geocoding-api.open-meteo.com": geocoder(18.0111, -66.6141),
      "https://geocoding.geo.census.gov": ponce,
      [SOURCES.ceeMayors]: new Response(Buffer.from(ceeXml, "latin1")),
      [SOURCES.senadores]: senadoList,
      [SOURCES.camara]: camara,
      ...Object.fromEntries(Object.entries(senadoProfiles).map(([path, html]) => [`https://senado.pr.gov${path}`, html])),
      "https://senado.pr.gov/": senadoHome,
      "https://www.camara.pr.gov/team/angel-a-fourquet-cordero/": "<main><p>Distrito: 24 - Ponce</p><p>Partido: PPD</p></main>",
    };
    const result = await myLocalGovernment({ location: "Ponce, PR" }, fakeFetch(routes) as any, now);
    expect(result).toMatchObject({ status: "found", territory: "pr", place: "Ponce", basis: "town" });
    if (result.status !== "found") throw new Error("expected found");
    const byId = Object.fromEntries(result.sections.map(s => [s.id, s]));
    expect(byId["pr-mayor"].people[0]).toMatchObject({ name: "Marlese Sifre", role: "Elected in the 2024 general election", party: { short: "PPD", color: "#EB1B24" } });
    expect(byId["pr-senate"].heading).toBe("Senators, District V (Ponce)");
    expect(byId["pr-senate"].people.map(p => [p.name, p.party?.short])).toEqual([["Marially González Huertas", "PPD"], ["Jamie Barlucea Rodríguez", "PNP"]]);
    expect(byId["pr-senate"].note).toBe("Puerto Rico also has 2 at-large senators (por acumulación).");
    expect(byId["pr-house"].heading).toBe("Representative, District 24 – Ponce");
    expect(byId["pr-house"].people.map(p => [p.name, p.party?.short, p.url])).toEqual([["Ángel A. Fourquet Cordero", "PPD", "https://www.camara.pr.gov/team/angel-a-fourquet-cordero/"]]);
    expect(byId["pr-house"].note).toContain("Ponce is split among House districts 23, 24");
    expect(result.meetings[0].items?.map(m => m.date)).toEqual(["2026-12-14"]);
  });

  it("Puerto Rico: a mayor who changed after 2024 replaces the 2024 winner", async () => {
    const routes: Record<string, unknown> = {
      "https://geocoding-api.open-meteo.com": geocoder(18.4589, -66.2677),
      "https://geocoding.geo.census.gov": census({ "Counties": { BASENAME: "Dorado" } }),
      [SOURCES.ceeMayors]: new Response(Buffer.from(ceeXml, "latin1")),
    };
    const result = await myLocalGovernment({ location: "Dorado, PR" }, fakeFetch(routes) as any, now);
    if (result.status !== "found") throw new Error("expected found");
    expect(result.sections[0]).toMatchObject({
      people: [{ name: "Aníbal José Torres", role: "Mayor since October 2025", party: { short: "PPD", color: "#EB1B24" } }],
      source: { label: "Metro Puerto Rico" },
    });
    expect(result.sections[0].note).toContain("Carlos López Rivera");
  });

  it("Puerto Rico in Spanish: headings, roles and notes follow the reader's language", async () => {
    const routes: Record<string, unknown> = {
      "https://geocoding-api.open-meteo.com": geocoder(18.0111, -66.6141),
      "https://geocoding.geo.census.gov": ponce,
      [SOURCES.ceeMayors]: new Response(Buffer.from(ceeXml, "latin1")),
      [SOURCES.senadores]: senadoList,
      [SOURCES.camara]: camara,
      ...Object.fromEntries(Object.entries(senadoProfiles).map(([path, html]) => [`https://senado.pr.gov${path}`, html])),
      "https://senado.pr.gov/": senadoHome,
      "https://www.camara.pr.gov/team/angel-a-fourquet-cordero/": "<main><p>Distrito: 24 - Ponce</p><p>Partido: PPD</p></main>",
    };
    const result = await myLocalGovernment({ location: "Ponce, PR", language: "es" }, fakeFetch(routes) as any, now);
    if (result.status !== "found") throw new Error("expected found");
    const byId = Object.fromEntries(result.sections.map(s => [s.id, s]));
    expect(byId["pr-mayor"].heading).toBe("Alcaldía de Ponce");
    expect(byId["pr-mayor"].people[0].role).toBe("Electo(a) en las elecciones generales de 2024");
    expect(byId["pr-mayor"].source.label).toBe("Resultados de la CEE 2024");
    expect(byId["pr-senate"].heading).toBe("Senadores, Distrito V (Ponce)");
    expect(byId["pr-senate"].note).toBe("Puerto Rico también tiene 2 senadores por acumulación.");
    expect(byId["pr-house"].heading).toBe("Representante, Distrito 24 – Ponce");
    expect(byId["pr-house"].note).toContain("Ponce se divide entre los distritos representativos 23, 24");
    expect(result.meetings[0].heading).toBe("Próximas vistas públicas del Senado");
  });

  it("Puerto Rico in Spanish: a mayor who changed since 2024, as the sources describe her or him", async () => {
    const routes: Record<string, unknown> = {
      "https://geocoding-api.open-meteo.com": geocoder(18.4589, -66.2677),
      "https://geocoding.geo.census.gov": census({ "Counties": { BASENAME: "Dorado" } }),
      [SOURCES.ceeMayors]: new Response(Buffer.from(ceeXml, "latin1")),
    };
    const result = await myLocalGovernment({ location: "Dorado, PR", language: "es" }, fakeFetch(routes) as any, now);
    if (result.status !== "found") throw new Error("expected found");
    expect(result.sections[0].people[0].role).toBe("Alcalde desde octubre de 2025");
    expect(result.sections[0].note).toContain("muerte del alcalde Carlos López Rivera");
  });

  it("Puerto Rico: a source that fails leaves its link, not an error", async () => {
    const routes: Record<string, unknown> = {
      "https://geocoding-api.open-meteo.com": geocoder(18.0111, -66.6141),
      "https://geocoding.geo.census.gov": ponce,
      [SOURCES.ceeMayors]: new Response("down", { status: 503 }),
      [SOURCES.senadores]: new Response("blocked", { status: 403 }),
      [SOURCES.camara]: camara,
    };
    const result = await myLocalGovernment({ location: "Ponce, PR" }, fakeFetch(routes) as any, now);
    if (result.status !== "found") throw new Error("expected found");
    expect(result.sections.map(s => [s.id, s.unavailable])).toEqual([["pr-mayor", true], ["pr-senate", true], ["pr-house", false]]);
    expect(result.meetings[0].items).toBeNull();
  });

  it("Guam: village mayor and vice mayor, village and Legislature meetings", async () => {
    const routes: Record<string, unknown> = {
      "https://geocoding-api.open-meteo.com": geocoder(13.518, 144.8378),
      "https://geocoding.geo.census.gov": census({ "County Subdivisions": { NAME: "Dededo municipality", BASENAME: "Dededo" }, "Counties": { NAME: "Guam", BASENAME: "Guam" } }),
      [SOURCES.mcogDirectory]: mcog,
      [SOURCES.mcogMeetings]: openGov,
      [SOURCES.guamLegislature]: guamHome,
    };
    const result = await myLocalGovernment({ location: "Dededo, Guam" }, fakeFetch(routes) as any, now);
    if (result.status !== "found") throw new Error("expected found");
    expect(result.place).toBe("Dededo");
    expect(result.sections[0]).toMatchObject({ heading: "Dededo mayor and vice mayor" });
    expect(result.sections[0].people.map(p => p.role)).toEqual(["Mayor", "Vice Mayor"]);
    expect(result.meetings[0].items?.map(m => m.title)).toEqual(["Dededo Municipal Planning Council Public Hearing"]);
    expect(result.meetings[0].source.url).toBe("https://go.opengovguam.com/meetings_list/mcog?district_mcog=Dededo");
    expect(result.meetings[1].items?.map(m => m.date)).toEqual(["2026-12-14", "2026-12-15"]);
  });

  it("Guam: matches MCOG's longer names and keeps Hågat apart from Hagåtña", async () => {
    for (const [census_, expected] of [["Asan", "Asan-Maina"], ["Hågat", "Hågat"]] as const) {
      clearLocalGovernmentCache();
      const routes: Record<string, unknown> = {
        "https://geocoding-api.open-meteo.com": geocoder(13.4, 144.7),
        "https://geocoding.geo.census.gov": census({ "County Subdivisions": { BASENAME: census_ } }),
        [SOURCES.mcogDirectory]: mcog,
      };
      const result = await myLocalGovernment({ location: `${census_}, Guam` }, fakeFetch(routes) as any, now);
      if (result.status !== "found") throw new Error("expected found");
      expect(result.place).toBe(expected);
      expect(result.sections[0].people).toHaveLength(1);
    }
  });

  it("USVI: district senators, the at-large senator and upcoming sessions", async () => {
    const routes: Record<string, unknown> = {
      "https://geocoding-api.open-meteo.com": geocoder(17.7466, -64.736),
      "https://geocoding.geo.census.gov": census({ "Counties": { NAME: "St. Croix Island", BASENAME: "St. Croix" } }),
      [SOURCES.legvi]: legviHome,
      "https://legvi.org/legislature/36th/": legviList,
      ...legviProfiles,
      [SOURCES.legviEvents]: legviRss,
    };
    const result = await myLocalGovernment({ location: "Christiansted, VI" }, fakeFetch(routes) as any, now);
    if (result.status !== "found") throw new Error("expected found");
    expect(result.place).toBe("St. Croix");
    expect(result.sections[0]).toMatchObject({ heading: "Senators, St. Croix district (36th Legislature)" });
    expect(result.sections[0].people.map(p => [p.name, p.email])).toEqual([["Kenneth L Gittens", "senatorgittens@legvi.org"], ["Kurt A Vialet", "senatorkurtvialet@legvi.org"]]);
    expect(result.sections[1].people.map(p => p.name)).toEqual(["Angel L Bolques Jr"]);
    expect(result.meetings[0].items?.map(m => m.title)).toEqual(["REGULAR SESSION"]);
  });

  it("USVI: St. John readers get the St. Thomas/St. John district", async () => {
    const routes: Record<string, unknown> = {
      "https://geocoding-api.open-meteo.com": geocoder(18.33, -64.79),
      "https://geocoding.geo.census.gov": census({ "Counties": { BASENAME: "St. John" } }),
      [SOURCES.legvi]: legviHome,
      "https://legvi.org/legislature/36th/": legviList,
      ...legviProfiles,
    };
    const result = await myLocalGovernment({ location: "Cruz Bay, VI" }, fakeFetch(routes) as any, now);
    if (result.status !== "found") throw new Error("expected found");
    expect(result.sections[0].heading).toBe("Senators, St. Thomas/St. John district (36th Legislature)");
    expect(result.sections[0].people.map(p => p.name)).toEqual(["Milton E Potter"]);
  });
  it("CNMI: mayor, senators, district representatives and upcoming sessions", async () => {
    const routes = cnmiRoutes({ "Counties": { BASENAME: "Saipan" }, "County Subdivisions": { BASENAME: "3" }, "Incorporated Places": { BASENAME: "Garapan" } });
    const result = await myLocalGovernment({ location: "Garapan, MP" }, fakeFetch(routes) as any, new Date("2026-12-26T00:00:00Z"));
    if (result.status !== "found") throw new Error("expected found");
    expect(result).toMatchObject({ territory: "mp", place: "Garapan" });
    const byId = Object.fromEntries(result.sections.map(s => [s.id, s]));
    expect(byId["mp-mayor"].people.map(p => [p.name, p.role, p.party?.short])).toEqual([['Ramon "RB" Jose Blas Camacho', "Mayor", "I"]]);
    expect(byId["mp-mayor"].note).toContain("Jan. 11, 2027");
    expect(byId["mp-senate"].heading).toBe("Senators, Saipan and the Northern Islands (24th Legislature)");
    expect(byId["mp-senate"].people.map(p => [p.name, p.role])).toEqual([["Corina Lorraine Magofna", "Senator, Vice President"], ["Celina Roberto Babauta", "Senator"]]);
    expect(byId["mp-house"].heading).toBe("Representatives, Election District 3 (24th Legislature)");
    expect(byId["mp-house"].people.map(p => p.name)).toEqual(["Edmund Sablan Villagomez", "Marissa Renee Flores", "Blas Jonathan Tenorio Attao"]);
    expect(byId["mp-house"].people[0]).toMatchObject({ role: "Representative, Speaker", phone: "(670) 664-8971" });
    expect(result.meetings[0].items?.map(m => [m.date, m.time])).toEqual([["2026-12-29", "9:30 a.m."]]);
  });

  it("CNMI: a new mayor shows as mayor-elect until Jan. 11, 2027, then as mayor", async () => {
    const place = { "Counties": { BASENAME: "Tinian" }, "County Subdivisions": { BASENAME: "6" }, "Incorporated Places": { BASENAME: "San Jose (Tinian Municipality)" } };
    const before = await myLocalGovernment({ location: "San Jose, MP" }, fakeFetch(cnmiRoutes(place)) as any, new Date("2026-12-26T00:00:00Z"));
    if (before.status !== "found") throw new Error("expected found");
    expect(before.sections[0].people.map(p => [p.name, p.role])).toEqual([
      ["Edwin P. Aldan", "Mayor"], ["Antonio San Nicolas Borja", "Mayor-elect, takes office Jan. 11, 2027"]]);
    expect(before.sections.find(s => s.id === "mp-senate")?.people.map(p => p.name)).toEqual(["Karl Rosario King-Nabors"]);
    clearLocalGovernmentCache();
    const after = await myLocalGovernment({ location: "San Jose, MP" }, fakeFetch(cnmiRoutes(place)) as any, new Date("2027-01-11T00:00:00Z"));
    if (after.status !== "found") throw new Error("expected found");
    expect(after.sections[0].people.map(p => p.name)).toEqual(["Antonio San Nicolas Borja"]);
    expect(after.sections[0].note).toBeNull();
    expect(after.sections.find(s => s.id === "mp-house")?.note).toBeNull();
  });

  it("CNMI: Rota is Election District 7 even without a Census district", async () => {
    const routes = cnmiRoutes({ "Counties": { BASENAME: "Rota" }, "County Subdivisions": { BASENAME: "Municipality subdivision not defined" } });
    const result = await myLocalGovernment({ location: "Songsong, MP" }, fakeFetch(routes) as any, new Date("2026-12-26T00:00:00Z"));
    if (result.status !== "found") throw new Error("expected found");
    expect(result.place).toBe("Rota");
    expect(result.sections.find(s => s.id === "mp-house")?.people.map(p => p.name)).toEqual(["Julie Marie Atalig Ogo"]);
    expect(result.sections.find(s => s.id === "mp-senate")?.people.map(p => p.name)).toEqual(["Paul Atalig Manglona"]);
  });

  it("American Samoa: senators and representatives for the reader's districts", async () => {
    const routes = asRoutes({ "Counties": { BASENAME: "Eastern" }, "County Subdivisions": { BASENAME: "Ma'oputasi" }, "Incorporated Places": { BASENAME: "Pago Pago" } });
    const result = await myLocalGovernment({ location: "Pago Pago, AS" }, fakeFetch(routes) as any, new Date("2026-12-26T00:00:00Z"));
    if (result.status !== "found") throw new Error("expected found");
    expect(result).toMatchObject({ territory: "as", place: "Pago Pago", meetings: [] });
    const [senate, house] = result.sections;
    expect(senate.heading).toBe("Senators, Senate District 6");
    expect(senate.people.map(p => [p.name, p.role])).toEqual([
      ["Tuaolo M. Fruean", "Senator (Maoputasi 2), Senate President"], ["Ponausuia Luce Ponausuia", "Senator (Maoputasi 1)"], ["Fano Frank M. Shimasaki", "Senator (Maoputasi 3)"]]);
    expect(senate.note).toContain("(684) 633-4565");
    expect(house.heading).toBe("Representatives, House District 9");
    expect(house.people.map(p => p.name)).toEqual(["Trude Gasetotolemasina Ledoux -Sunia"]);
    expect(house.note).toContain("Jan. 3, 2027");
    expect(house.also?.url).toBe(SOURCES.asResults2026);
  });

  it("American Samoa: a village the district law doesn't name lists its county's seats", async () => {
    const routes = asRoutes({ "County Subdivisions": { BASENAME: "Ma'oputasi" }, "Incorporated Places": { BASENAME: "Anua" } });
    const result = await myLocalGovernment({ location: "Anua, AS" }, fakeFetch(routes) as any, new Date("2027-01-04T00:00:00Z"));
    if (result.status !== "found") throw new Error("expected found");
    const house = result.sections.find(s => s.id === "as-house");
    expect(house?.heading).toBe("Representatives, Ma'oputasi county");
    expect(house?.people.map(p => p.name)).toEqual(["Vailoata Eteuati Amituana'i", "Trude Gasetotolemasina Ledoux -Sunia", "Tapai Alailepule Benjamin Vaivao"]);
    expect(house?.note).toContain("Anua isn't named");
    expect(house?.note).not.toContain("Jan. 3");
  });

  it("American Samoa: Manu'a readers see Manu'a's representatives", async () => {
    const routes = asRoutes({ "County Subdivisions": { BASENAME: "Ta'u" }, "Incorporated Places": { BASENAME: "Si'ufaga" } });
    const result = await myLocalGovernment({ location: "Ta'u, AS" }, fakeFetch(routes) as any, new Date("2026-12-26T00:00:00Z"));
    if (result.status !== "found") throw new Error("expected found");
    expect(result.sections.map(s => s.heading)).toEqual(["Senators, Senate District 1", "Representatives, Manu'a"]);
    expect(result.sections[1].people.map(p => p.name)).toEqual(["Fetu Fetui Jr.", "Tiaoalii Fauagiga Sai"]);
  });
});
