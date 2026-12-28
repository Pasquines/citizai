import { afterEach, describe, expect, it } from "vitest";
import { loadVaForums, parseTownHallForums, setVaForumsForTest, TOWN_HALL_FORUMS, vaForumEvents } from "./va-comment-forums";
import { calendarEvents } from "./calendar-output";
import { visibleCivicEvents } from "./civic-starter-events";

// Rows from https://townhall.virginia.gov/L/Forums.cfm on Dec. 28, 2026 (line breaks shortened), one of
// each kind of forum, each under its board's heading row.
const PAGE = `<table>
<tr>
<td colspan=3 style="background-color: #DAEDED; font-weight:bold;">Board for Barbers and Cosmetology</td>
</tr>
<tr>
<td style="width: 80px; text-align: center">
<A href="comments.cfm?stageid=11190">View and<br>Enter<br>Comments</A>
</td>
<td style="width: 260px;">
<div style="margin-bottom: 8px;">
Chapter: <a href="ViewChapter.cfm?chapterid=2194" class="link2">[18&nbsp;VAC&nbsp;41&nbsp;&#8209;&nbsp;20]</a>
</div>
Barbering and Cosmetology Regulations
</td>
<td style="width: 470px;">
<table style="border: 0px;">
<tr>
<td style="border: 0px"><A href="viewaction.cfm?actionid=6687" class="linkgreen">Action:</A></td>
<td style="border: 0px">
Cosmetology Compact Amendment
</td>
</tr>
<tr>
<td style="border: 0px"><A href="viewstage.cfm?stageid=11190" class="linkgreen">Stage:</A></td>
<td style="border: 0px">
Final
</td>
</tr>
</table>
<div style="font-size: 10px">&nbsp;</div>
<div style="float: left; width: 120px;">
&nbsp;Closes: 1/27/27
</div>
<div style="float: left; width: 119px;">
0 comments
</div>
</td>
</tr>
<tr>
<td colspan=3 style="background-color: #DAEDED; font-weight:bold;">Board of Dentistry</td>
</tr>
<tr>
<td style="width: 80px; text-align: center">
<A href="comments.cfm?petitionid=469">View and<br>Enter<br>Comments</A>
</td>
<td style="width: 260px;">
<div style="margin-bottom: 8px;">
Chapter: <a href="ViewChapter.cfm?chapterid=2833" class="link2">[18&nbsp;VAC&nbsp;60&nbsp;&#8209;&nbsp;25]</a>
</div>
Regulations Governing the Practice of Dental Hygiene
</td>
<td style="width: 470px;">
<div style="float: left;">
&nbsp;<A href="ViewPetition.cfm?petitionid=469" class="linkgreen">Petition for Rulemaking</A>
</div>
<div style="float: left; width: 300px; margin-left: 6px;">
Elimination of active practice requirement for dental hygienist licensure by credentials pathway
</div>
<div style="clear: left; font-size: 1px;">&nbsp;</div>
<div style="font-size: 10px">&nbsp;</div>
<div style="float: left; width: 120px;">
&nbsp;Closes: 1/27/27
</div>
<div style="float: left; width: 119px;">
0 comments
</div>
</td>
</tr>
<tr>
<td colspan=3 style="background-color: #DAEDED; font-weight:bold;">State Board of Behavioral Health and Developmental Services</td>
</tr>
<tr>
<td style="width: 80px; text-align: center">
<A href="comments.cfm?generalnoticeid=3541">View and<br>Enter<br>Comments</A>
</td>
<td style="width: 260px;">
Draft amendments to the Certified Recovery Residences Regulations (Chapter 260)
</td>
<td style="width: 470px;">
<div style="float: left;">
<A href="ViewNotice.cfm?gnid=3541" class="linkgreen">General Notice</A>
</div>
<div style="float: left; width: 325px; margin-left: 6px;">
Draft amendments to the Certified Recovery Residences Regulations (Chapter 260)
</div>
<div style="clear: left; font-size: 1px;">&nbsp;</div>
<div style="font-size: 10px">&nbsp;</div>
<div style="float: left; width: 120px;">
&nbsp;Closes: 12/31/26
</div>
<div style="float: left; width: 119px;">
14 comments
</div>
<div style="float: left;">
Last comment:
12/28/26 11:28 am
</div>
</td>
</tr>
<tr>
<td colspan=3 style="background-color: #DAEDED; font-weight:bold;">State Board of Health</td>
</tr>
<tr>
<td style="width: 80px; text-align: center">
<A href="comments.cfm?periodicreviewid=2702">View and<br>Enter<br>Comments</A>
</td>
<td style="width: 260px;">
<div style="margin-bottom: 8px;">
Chapter: <a href="ViewChapter.cfm?chapterid=2588" class="link2">[12&nbsp;VAC&nbsp;5&nbsp;&#8209;&nbsp;11]</a>
</div>
Public Participation Guidelines
</td>
<td style="width: 470px;">
<div style="float: left;">
&nbsp;<A href="ViewPReview.cfm?PRID=2702" class="linkt">Periodic Review</A>
</div>
<div style="clear: left; font-size: 1px;">&nbsp;</div>
<div style="font-size: 10px">&nbsp;</div>
<div style="float: left; width: 120px;">
&nbsp;Closes: 1/5/27
</div>
<div style="float: left; width: 119px;">
0 comments
</div>
</td>
</tr>
</table>`;

afterEach(() => setVaForumsForTest(null));

describe("Virginia public comment forums (Regulatory Town Hall)", () => {
  it("reads each open forum under its board, with its own comment page", () => {
    const forums = parseTownHallForums(PAGE);
    expect(forums).toHaveLength(4);
    expect(forums[0]).toEqual({
      id: "stageid-11190", kind: "Regulatory action", board: "Board for Barbers and Cosmetology",
      chapter: "18 VAC 41 - 20", chapterTitle: "Barbering and Cosmetology Regulations",
      subject: "Cosmetology Compact Amendment", stage: "Final", closes: "2027-01-27",
      url: "https://townhall.virginia.gov/L/comments.cfm?stageid=11190",
    });
    expect(forums[1]).toMatchObject({
      kind: "Petition for rulemaking", board: "Board of Dentistry", stage: null,
      subject: "Elimination of active practice requirement for dental hygienist licensure by credentials pathway",
    });
    expect(forums[2]).toMatchObject({
      kind: "General notice", chapter: null, chapterTitle: null, closes: "2026-12-31",
      subject: "Draft amendments to the Certified Recovery Residences Regulations (Chapter 260)",
      board: "State Board of Behavioral Health and Developmental Services",
    });
    expect(forums[3]).toMatchObject({ kind: "Periodic review", subject: null, chapterTitle: "Public Participation Guidelines", closes: "2027-01-05" });
  });

  it("becomes the day each forum closes on Virginia readers' calendar, dropping closed ones", () => {
    setVaForumsForTest(parseTownHallForums(PAGE));
    const events = vaForumEvents(new Date("2027-01-02T15:00:00Z"));
    expect(events.map(e => e.title)).toEqual([
      "Public comment closes: Cosmetology Compact Amendment",
      "Public comment closes: Elimination of active practice requirement for dental hygienist licensure by credentials pathway",
      "Public comment closes: Public Participation Guidelines",
    ]);
    expect(events[0]).toMatchObject({
      date: new Date("2027-01-27T00:00:00Z"), type: "Deadline", jurisdiction: "va", time: null,
      url: "https://townhall.virginia.gov/L/comments.cfm?stageid=11190",
      description: "Board: Board for Barbers and Cosmetology. Regulatory action, Final stage. Regulation: 18 VAC 41 - 20 Barbering and Cosmetology Regulations. Comments are posted on the forum's page on the Virginia Regulatory Town Hall.",
    });
    // Still listed on its closing day in Virginia (11 p.m. there is the next day in UTC).
    expect(vaForumEvents(new Date("2027-01-28T03:30:00Z")).some(e => e.title.endsWith("Cosmetology Compact Amendment"))).toBe(true);
  });

  it("show on Virginia's calendar and feeds only", () => {
    const now = new Date("2026-12-28T15:00:00Z");
    setVaForumsForTest(parseTownHallForums(PAGE));
    expect(calendarEvents("va", now).filter(e => e.id.startsWith("vatownhall-"))).toHaveLength(4);
    expect(calendarEvents("md", now).some(e => e.id.startsWith("vatownhall-"))).toBe(false);
    expect(visibleCivicEvents([], now).find(e => e.id.startsWith("vatownhall-"))).toMatchObject({ jurisdiction: "va", createdBy: null });
  });

  it("refuses a page it can't read, so the last good list is kept", async () => {
    await expect(loadVaForums((async () => new Response("", { status: 500 })) as unknown as typeof fetch)).rejects.toThrow(/500/);
    await expect(loadVaForums((async () => new Response("<html>redesigned</html>", { status: 200 })) as unknown as typeof fetch)).rejects.toThrow(/no forums/);
    const asked: string[] = [];
    await loadVaForums((async (url: string) => { asked.push(url); return new Response(PAGE); }) as unknown as typeof fetch);
    expect(asked).toEqual([TOWN_HALL_FORUMS]);
  });
});
