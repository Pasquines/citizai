# Changelog

What changed in Citizai, newest first. Each entry links to its pull request, which has the details.

Dates are when a change was merged into `main`. It reaches [citiz.ai](https://citiz.ai) when the app is next republished. Work before November 30, 2026 happened before pull requests were used; see the git history.

## 2026-12-26

- Home page and public pages, from outside UI feedback: first-time visitors whose browser is set to Spanish now see the site in Spanish (it was English until they found the setting), and the header has a one-tap English/Español switch. The page's language is set for screen readers. [#120](https://github.com/Pasquines/citizai/pull/120)
- Public header: once you scroll, it turns solid berry with white text instead of sitting over the page text. [#120](https://github.com/Pasquines/citizai/pull/120)
- Home page on phones held upright: the features show as two-up square tiles with just the icon and name, so the section fits in about a screen and a half; turned sideways, the full cards come back. Descriptions stay available to screen readers. [#120](https://github.com/Pasquines/citizai/pull/120)
- Feedback button: it now steps aside while you scroll down, so it never covers what you're reading on a phone, and comes back when you scroll up. [#121](https://github.com/Pasquines/citizai/pull/121)
- January handovers: governors and congressional delegates now count only terms that have started, so an officeholder-elect listed early with a January start date doesn't show before taking office. The USVI senators heading names the Legislature the list comes from (the 37th is seated in January). [#121](https://github.com/Pasquines/citizai/pull/121)
- Privacy policy (/privacy) and terms of use (/terms), in English and Spanish, following the site language, with an effective date at the top. Linked in the site footer and under the sign-up buttons ("By signing up, you agree to our terms and privacy policy"). [#106](https://github.com/Pasquines/citizai/pull/106)
- Name and logo: the Citizai name and logo belong to Pasquines and Opsin and aren't covered by the MIT License; projects built on the code use their own name and say they are "powered by Citizai." Added to the README, About and Developers pages. [#103](https://github.com/Pasquines/citizai/pull/103)
- New sources for DC, Maryland and Virginia readers, each feed checked by hand: DC Witness, El Tiempo Latino (Spanish), Washington Hispanic (Spanish), NBC4 Washington (local news), the Washington Blade's local news and the District Department of Transportation (road closures and traffic advisories); Capital News Service and Baltimore Brew in Maryland; VPM News, The Richmonder, Potomac Local News and the Prince William Times in Virginia. From DC government feeds Citizai now keeps only news releases, leaving out staff biographies and other pages those feeds also list. [#122](https://github.com/Pasquines/citizai/pull/122)
- Sources that were showing press-release ads, obituaries or wire stories now follow their local news sections: The Guam Daily Post, The Virgin Islands Daily News, Marianas Variety, Loudoun Now and The Frederick News-Post (county government coverage). [#122](https://github.com/Pasquines/citizai/pull/122)
- Northern Mariana Islands readers: "Your local government" now shows their mayor, their senators (Rota, Tinian and Aguiguan, or Saipan and the Northern Islands) and their election district's representatives, with party and phone where the Legislature lists them, plus upcoming Legislature sessions and hearings (cnmileg.net). Mayors come from each mayor's office and the Commonwealth Election Commission's certified 2026 results; where a new mayor was elected, the card shows the mayor-elect until officials take office on Jan. 11, 2027 (CNMI Constitution, Art. VIII, Sec. 4). [#123](https://github.com/Pasquines/citizai/pull/123)
- American Samoa readers: "Your local government" now shows their senators and representatives, from the Fono member list on the American Samoa Government's site. Districts follow the American Samoa Code (§ 2.0202 for the Senate, § 2.0302 for the House, by county and, in Sua and Ma'oputasi, by village); where the law doesn't name the reader's village, all of the county's representatives are listed. The card notes that representatives elected on Nov. 3, 2026 take office on Jan. 3, 2027. Village and district officials (pulenu'u, county chiefs, district governors) aren't included: no official list was found to read. [#123](https://github.com/Pasquines/citizai/pull/123)
- DC readers: "Your officials" now shows DC's mayor, which it left out before. Muriel Bowser is listed (Executive Office of the Mayor), along with Mayor-elect Janeese Lewis George (DC Board of Elections certified results). At noon on Jan. 2, 2027, when the new term begins (D.C. Code § 1-204.21), only the new mayor is shown. Officials with an official website now link to it. [#124](https://github.com/Pasquines/citizai/pull/124)
- No AI: readers can pick "No AI" in Settings (AI buttons) or at sign-up. It hides "How does this impact me?", the daily digest, the writing helper and "Enhance with AI". In the ask, letter and petition dialogs, a note explains that AI is off and where to turn it back on. AI page translation (Samoan, Chamorro) also stops, leaving English or Spanish. The server refuses AI requests from readers who chose No AI. Links to the original story and to Google Translate stay. [#125](https://github.com/Pasquines/citizai/pull/125)
- Install Citizai: Settings and the site settings menu show an "Install Citizai" button when the browser offers one. On iPhone and iPad they explain how to add it from Safari's Share menu. A small offline page (in English and Spanish) shows when there's no connection. Citizai keeps no copies of pages or data on the device. [#126](https://github.com/Pasquines/citizai/pull/126)
- Open feeds: Citizai now publishes RSS feeds of the latest stories from the newsrooms it follows. There's one for everything at citiz.ai/feeds/news.xml and one for each place, listed at citiz.ai/feeds. Each item is the newsroom's headline and excerpt and links to the newsroom's site. Readers' private feeds are never included. The Developers page explains how to subscribe. [#126](https://github.com/Pasquines/citizai/pull/126)
- News stays fresh without anyone visiting. Every 20 minutes, a scheduled job on GitHub Actions reads every newsroom feed in the Sources sheet and stores new stories. Before this, feeds were refreshed only when someone opened the app. Readers' own private feeds are still refreshed by the app only, so they never show up in the job's public logs. [#127](https://github.com/Pasquines/citizai/pull/127)
- Two newsroom feeds that kept failing now load. Sin Comillas has a stray "&" in a link, and Prince George's County puts a date element inside each story's id. Both turned up in the first scheduled refresh. [#128](https://github.com/Pasquines/citizai/pull/128)
- Weather warnings by push (built, not yet switched on). In Settings, readers can turn on "Weather warnings on this device" to get the National Weather Service's severe and extreme warnings for their place as browser notifications. It uses the open Web Push standard, not a paid service. A scheduled job checks every 10 minutes, and each warning is sent once. On iPhone and iPad, Citizai has to be added to the home screen first. Devices with alerts on are included in "Download my data" and removed when an account is deleted. It stays off, showing "Coming soon", until the push keys are added. [#129](https://github.com/Pasquines/citizai/pull/129)
- Accessibility: an automated WCAG 2.2 AA check (axe) of the public pages and key in-app screens, in light and dark mode at desktop and phone widths, found five issues, all now fixed. Pinch-to-zoom was blocked on phones. The site settings button, the English/Español switch and the footer's social links had spoken names that didn't include their visible words. Settings' "Add sources" button and, on phones, the officials list's "Draft message" buttons had no spoken name. Anyone can rerun the check with `node scripts/a11y-audit.mjs <site address>`. [#130](https://github.com/Pasquines/citizai/pull/130)
- Map of warning areas: when weather alerts are open, "Show warning areas on a map" draws the areas the National Weather Service mapped for those warnings, on OpenStreetMap (red for severe or extreme). The map loads only when asked for, and the list above it still names every area, including warnings that cover whole zones and have no shape to draw. Muted text in the alerts box is now dark enough to read (WCAG AA contrast). [#131](https://github.com/Pasquines/citizai/pull/131)
- Automatic checks: a GitHub Actions job now runs the type check, the full test suite and a production build, on each pull request and on `main`. It uses no secrets. [#132](https://github.com/Pasquines/citizai/pull/132)
- Civic calendar: more legal holidays, each from the law that sets it. Puerto Rico: Día de Reyes (Act No. 3 of 1931) and Viernes Santo (Political Code of 1902, Art. 387). Maryland: Lincoln's Birthday, Maryland Day, Good Friday, Defenders' Day and American Indian Heritage Day (General Provisions § 1-111). Virginia: the Friday after Thanksgiving and Election Day (Code of Virginia § 2.2-3300). New Year's Day, Christmas and other days on the federal list already show for everyone, so they aren't repeated. [#133](https://github.com/Pasquines/citizai/pull/133)
- Tribal nations, for DC, Maryland and Virginia readers: "Find your elected officials" now has a Tribal nations card. It shows whether the center of the reader's town is in a tribal area on US Census Bureau maps (for example, the Pamunkey state reservation), the tribal governments with offices in the reader's state with their leader, phone, email and website from the BIA Tribal Leaders Directory, and the tribes recognized by Virginia or Maryland only, from each state's list. Citizai doesn't ask about tribal membership, and nothing about the reader is sent to BIA. [#134](https://github.com/Pasquines/citizai/pull/134)
- Follow Bluesky and Mastodon accounts: in Settings, "Add your own source" now takes a Bluesky or Mastodon profile, by its address or handle (@citiz.ai, @user@mastodon.social). Citizai reads the profile's public RSS feed, so the posts appear in your For You like any other source, only for you. Citizai doesn't post to those networks or sign in to them. Posts without a headline (Bluesky and Mastodon posts have none) use the post's first sentence instead of "Untitled." The integrations page now marks Bluesky, Mastodon, tribal nations and alerts as in progress. [#135](https://github.com/Pasquines/citizai/pull/135)
- Civic feed, for newsrooms and public offices: an open format for sharing meetings, hearings, comment periods, deadlines and closures. It's a JSON Feed with a few extra fields (kind, start or deadline, place, agency, and the government's own record). Readers add its link in the civic calendar like an .ics or RSS link; items go on the calendar as the feed states them, with no AI. The newsrooms page (citiz.ai/partners/newsrooms) has a checker that reads a feed and explains any problems without saving anything, and the docs describe every field in English and Spanish. The Developers page now links to the code on GitHub. [#136](https://github.com/Pasquines/citizai/pull/136)

## 2026-12-09

- Weather alerts fold into one line ("Weather alerts: Rip Current Statement, High Surf Advisory") that opens for details. The same alert over several areas shows once, "What to do" opens on request, and readers can dismiss one alert or all of them (remembered in their browser until the alert ends or changes). [#111](https://github.com/Pasquines/citizai/pull/111)
- Sign-in: the "Continue with Google" button kept a dark label on hover instead of turning white on a light background. [#111](https://github.com/Pasquines/citizai/pull/111)
- "Send feedback" (site footer and the signed-in sidebar) opens Citizai's own form, with no extra sign-in. Each message is saved and added as a comment on the Citizai Trello card with the page it came from; an email is included only if the person adds one. Replaces Replit's feedback widget, which asked people to sign in to Replit. [#112](https://github.com/Pasquines/citizai/pull/112)
- The site footer now appears on every page, including sign-in, sign-up, onboarding and "page not found" (which now has plain wording and a link home). [#113](https://github.com/Pasquines/citizai/pull/113)
- "Send feedback" in the footer now hovers like the links beside it: the label turns white and an underline draws in from the left. [#114](https://github.com/Pasquines/citizai/pull/114)
- A floating "Feedback" button on every page, bottom right, opens the same feedback form. It slides in a moment after the page loads, fills with blue on hover like other buttons, shows only its icon on phones, and steps aside while the footer is on screen. It follows the site's reduce-motion setting. [#115](https://github.com/Pasquines/citizai/pull/115)
- Settings → Sources: the "Search sources" list scrolls with the mouse wheel and trackpad again (it only scrolled by dragging the scrollbar). [#116](https://github.com/Pasquines/citizai/pull/116)
- DC readers: "Find your elected officials" now shows their Advisory Neighborhood Commission (ANC) and single-member district, their commissioner (or that the seat is vacant) with email and the ANC's website, and the next ANC meetings with links. All of it comes from DC's own sources, from the reader's saved street address: DC's address database and DC GIS (the data behind OANC's "Locate Your Commissioner") and the Office of ANCs' meeting calendar. The card shows when DC last updated the record and links to DC's ANC Locator Tool to check. Readers without a street address get a button to add one. [#117](https://github.com/Pasquines/citizai/pull/117)
- Puerto Rico, Guam and USVI readers: "Find your elected officials" now has a "Your local government" card, from each government's own site. Puerto Rico: the reader's district senators and representative (senado.pr.gov, camara.pr.gov), the mayor elected in 2024 (the State Elections Commission's final count, labeled as such), and upcoming Senate public hearings. Guam: the village mayor and vice mayor (Mayors' Council of Guam), the village's upcoming meetings, and the Legislature's upcoming hearings and sessions. USVI: the district senators and the senator at large, and upcoming Legislature sessions and hearings (legvi.org). Placement uses the center of the reader's town (US Census Bureau maps). A source that can't be reached shows its link instead. CNMI and American Samoa come later. [#118](https://github.com/Pasquines/citizai/pull/118)
- Puerto Rico mayors: the card now shows three mayors who took office after the 2024 election, each with its source: Vimarie Peña Dávila in Gurabo (CEE special election, August 2025), Aníbal José Torres in Dorado (after the death of Mayor Carlos López Rivera, October 2025) and Hiram Torres Montalvo in Cataño (CEE special election, sworn in October 2026). Other municipalities still show the 2024 winner, noting when changes were last checked. [#119](https://github.com/Pasquines/citizai/pull/119)
- Local officials (Puerto Rico, Guam, USVI and DC ANC cards) now show each person with their initials, a party badge in the party's colors where the source gives a party (Puerto Rico: initials and colors as the CEE publishes them; party from the Senate list and each representative's House profile), and round icon buttons for email, phone, official profile and website. Badge text switches between white and black to keep WCAG AA contrast. [#119](https://github.com/Pasquines/citizai/pull/119)

## 2026-12-03

- Sign-up: the "Choose your sources" step now follows the place you entered. Pasquines stays first, then newsrooms from your place, then national sources; other places' newsrooms are one click away, grouped by place. [#109](https://github.com/Pasquines/citizai/pull/109)
- The site footer now shows inside the app for signed-in readers too (without "Sign in"). [#110](https://github.com/Pasquines/citizai/pull/110)
- Weather alerts: left out the National Weather Service's test, exercise and system messages ("Test Message"); only real alerts show. [#110](https://github.com/Pasquines/citizai/pull/110)

## 2026-12-02


### No AI-made facts
- Switched off every tool that had AI produce facts: deadlines, fact-checks, reporting contacts, quizzes and more. AI now only summarizes and translates real articles, explains how a real story affects the reader, and helps draft letters and petitions without adding facts. [#87](https://github.com/Pasquines/citizai/pull/87)
- Resources: removed 17 unsourced guides and rebuilt the directory from links checked by hand. [#89](https://github.com/Pasquines/citizai/pull/89)

### New, sourced tools
- Power outage guide for Puerto Rico, the US Virgin Islands, Guam, the Northern Mariana Islands and American Samoa: how to report, what to report and what to expect, from each utility's own pages. [#88](https://github.com/Pasquines/citizai/pull/88)
- National helplines, each number checked on its official page. [#90](https://github.com/Pasquines/citizai/pull/90)
- Voter status: registration, lookup and election office links for the territories, DC, Maryland and Virginia. [#91](https://github.com/Pasquines/citizai/pull/91)

- Weather alerts on the home page: active National Weather Service watches and warnings for the reader's territory, DC, Maryland or Virginia, in NWS's own words, with civic dates that fall during the alert and links to the outage guide and helplines during storms. [#95](https://github.com/Pasquines/citizai/pull/95)

- Current temperature and sky next to the reader's place on the home page, from the National Weather Service hourly forecast (not available for American Samoa, which has no NWS gridded forecast). [#98](https://github.com/Pasquines/citizai/pull/98)
- Upcoming elections load on their own from the sourced calendar, with an official source link for each; removed the AI-style "View elections" button. [#98](https://github.com/Pasquines/citizai/pull/98)
- Puerto Rico bills come from Open States when it has them (with status and latest action), falling back to the SUTRA index; bills with no status no longer show an "Unknown" box, and source notes use plain language and neutral colors. [#98](https://github.com/Pasquines/citizai/pull/98)

- Find your officials: your two senators and your own member of the House (by district), with phone numbers and contact forms, from the House Clerk's and the Senate's official lists; the district comes from the Census Bureau using your street address, ZIP code or town. ZIP codes are now kept for this. [#99](https://github.com/Pasquines/citizai/pull/99)

### For the Citizai team
- Usage page at /admin (linked in the sidebar for the team only): reader totals, readers by place and language, settings choices, what readers keep, daily feature use, AI outputs and legislative import health. Totals only: no user ids, places or content are recorded per use. Access: verified @pasquines.us addresses, or the addresses in the ADMIN_EMAILS secret. [#100](https://github.com/Pasquines/citizai/pull/100)
- The usage page is open to verified @pasquines.us addresses plus any listed in the ADMIN_EMAILS secret (before, setting ADMIN_EMAILS replaced the @pasquines.us rule). [#108](https://github.com/Pasquines/citizai/pull/108)
- Usage page: a live "Right now" view like an analytics realtime page, refreshed every 5 seconds: signed-in readers active in the last 30 minutes, readers per minute, features used, readers by place and the latest activity. Held in the server's memory for 30 minutes and never saved; readers are counted with an unlinkable hash, never identified. [#107](https://github.com/Pasquines/citizai/pull/107)

- "Help me write it" on public comment cards: a four-step helper (where you stand, how it affects you, what you'd ask for, review) that arranges your own answers into a comment, with no AI and nothing added, then copies it and opens the official comment page. Tips come from regulations.gov's guide. [#101](https://github.com/Pasquines/citizai/pull/101)
- Take part in a bill: bill search results and legislative updates now have "Contact your members of Congress" (your own senators and representative, with phone numbers and contact forms), links to each legislature's own member pages and, where the legislature explains how, its page for testifying (DC Council, Maryland, Virginia), plus "Follow this bill", which adds it to the bill watchlist with its official link. Every link was checked on the official site. [#102](https://github.com/Pasquines/citizai/pull/102)

### Your data and privacy
- Settings → Your data: "Download my data" saves everything Citizai stores for your account, plus what its tools keep in your browser, as a JSON file. "Delete my account" removes your sign-in account and all of your Citizai data at once, after you type DELETE to confirm. [#104](https://github.com/Pasquines/citizai/pull/104)
- Events you add stay private unless you share them: a new "Share with other Citizai readers" option when adding an event, and a share button on events you added. Signed-in readers see shared events with a "Shared by a reader" label, never who added them; they don't appear in election countdowns or weather alerts, and the Citizai team can take one down. [#104](https://github.com/Pasquines/citizai/pull/104)
- Hid the email notifications setting and turned it off for everyone, since Citizai doesn't send email yet. [#104](https://github.com/Pasquines/citizai/pull/104)

### Feed and settings
- For You favors newsrooms that cover where the reader lives. [#83](https://github.com/Pasquines/citizai/pull/83)
- Readers can add a note that tunes the feed and AI buttons. [#84](https://github.com/Pasquines/citizai/pull/84)
- Readers choose how For You is ordered, including newest first. [#85](https://github.com/Pasquines/citizai/pull/85)
- Readers can add their own news sources, or suggest one that has no feed. [#86](https://github.com/Pasquines/citizai/pull/86)

### Fixes
- Sidebar: the "Civic tools" label and the collapse button share one row, removing an empty row. [#97](https://github.com/Pasquines/citizai/pull/97)
- The feed shows stored stories right away instead of waiting for every newsroom to be checked; new stories appear when the check finishes, and newsrooms are checked several at a time. [#96](https://github.com/Pasquines/citizai/pull/96)
- Locations saved as a bare ZIP code (before ZIPs were looked up) now show and work as a place name, for example "Cabo Rojo, Puerto Rico". [#94](https://github.com/Pasquines/citizai/pull/94)
- Started this changelog. [#93](https://github.com/Pasquines/citizai/pull/93)
- Mobile: one compact menu, toasts stay visible, and only the reader's own legislature shows. [#82](https://github.com/Pasquines/citizai/pull/82)
- Fixed broken links to Puerto Rico Senate and House members. [#92](https://github.com/Pasquines/citizai/pull/92)

## 2026-12-01

### Launch
- Citizai is open source. [#66](https://github.com/Pasquines/citizai/pull/66)
- Bilingual documentation site (English and Spanish). [#1](https://github.com/Pasquines/citizai/pull/1)
- Link previews, search engine setup and an icon that adapts to light and dark mode. [#80](https://github.com/Pasquines/citizai/pull/80)

### Pages
- Donate links for Pasquines and Opsin. [#70](https://github.com/Pasquines/citizai/pull/70)
- About: history facts, research and documentation links, partnership and an interactive diagram of the Citizai mark. [#46](https://github.com/Pasquines/citizai/pull/46), [#61](https://github.com/Pasquines/citizai/pull/61), [#62](https://github.com/Pasquines/citizai/pull/62), [#71](https://github.com/Pasquines/citizai/pull/71)
- Footer: official Pasquines logo, social links and research links. [#50](https://github.com/Pasquines/citizai/pull/50), [#67](https://github.com/Pasquines/citizai/pull/67), [#69](https://github.com/Pasquines/citizai/pull/69)

### Features
- US Virgin Islands bills, through Open States. [#72](https://github.com/Pasquines/citizai/pull/72)
- Readers choose Citizai's AI or their own assistant. [#55](https://github.com/Pasquines/citizai/pull/55), [#57](https://github.com/Pasquines/citizai/pull/57), [#58](https://github.com/Pasquines/citizai/pull/58)
- Federal Register notices get the "How does this affect me" button. [#77](https://github.com/Pasquines/citizai/pull/77)
- Territory ZIP codes resolve to a location, in onboarding too. [#78](https://github.com/Pasquines/citizai/pull/78)
- Feed: comment actions, source icons, faster search and compact cards. [#56](https://github.com/Pasquines/citizai/pull/56), [#60](https://github.com/Pasquines/citizai/pull/60)

### Design and fixes
- Roboto everywhere and one corner radius. [#48](https://github.com/Pasquines/citizai/pull/48), [#49](https://github.com/Pasquines/citizai/pull/49)
- Brand night palette and sign-in fixes. [#53](https://github.com/Pasquines/citizai/pull/53)
- Page translation keeps the page readable and shows progress. [#75](https://github.com/Pasquines/citizai/pull/75)
- Notification settings marked "Coming soon". [#76](https://github.com/Pasquines/citizai/pull/76)
- Corrected a fact about American Samoa. [#74](https://github.com/Pasquines/citizai/pull/74)
- Smaller fixes: [#47](https://github.com/Pasquines/citizai/pull/47), [#51](https://github.com/Pasquines/citizai/pull/51), [#52](https://github.com/Pasquines/citizai/pull/52), [#54](https://github.com/Pasquines/citizai/pull/54), [#59](https://github.com/Pasquines/citizai/pull/59), [#63](https://github.com/Pasquines/citizai/pull/63), [#64](https://github.com/Pasquines/citizai/pull/64), [#65](https://github.com/Pasquines/citizai/pull/65), [#68](https://github.com/Pasquines/citizai/pull/68), [#73](https://github.com/Pasquines/citizai/pull/73), [#79](https://github.com/Pasquines/citizai/pull/79), [#81](https://github.com/Pasquines/citizai/pull/81)

## 2026-11-30

### Pages
- Public homepage at /welcome, in English and Spanish. [#35](https://github.com/Pasquines/citizai/pull/35), [#36](https://github.com/Pasquines/citizai/pull/36)
- Get involved page, with open tasks from a public Trello board. [#10](https://github.com/Pasquines/citizai/pull/10), [#20](https://github.com/Pasquines/citizai/pull/20)
- Footer shows one official fact from each federal branch, such as when each chamber of Congress last met. [#16](https://github.com/Pasquines/citizai/pull/16), [#25](https://github.com/Pasquines/citizai/pull/25), [#26](https://github.com/Pasquines/citizai/pull/26), [#28](https://github.com/Pasquines/citizai/pull/28)

### Features
- Maryland and Virginia legislation, through Open States. [#9](https://github.com/Pasquines/citizai/pull/9)
- Pages translate into Samoan and Chamorro. [#6](https://github.com/Pasquines/citizai/pull/6), [#14](https://github.com/Pasquines/citizai/pull/14), [#15](https://github.com/Pasquines/citizai/pull/15)
- Civic calendar: import ICS or RSS calendars, local civic dates, holidays and community days from official sources instead of AI. [#39](https://github.com/Pasquines/citizai/pull/39), [#43](https://github.com/Pasquines/citizai/pull/43)
- Laws and cases search. [#40](https://github.com/Pasquines/citizai/pull/40)
- Tabbed civic resources catalog. [#42](https://github.com/Pasquines/citizai/pull/42)
- Cloudflare Web Analytics on the live site. [#12](https://github.com/Pasquines/citizai/pull/12)

### Design
- Shared header and wordmark, branded page transitions and brand blue. [#4](https://github.com/Pasquines/citizai/pull/4), [#7](https://github.com/Pasquines/citizai/pull/7), [#8](https://github.com/Pasquines/citizai/pull/8), [#13](https://github.com/Pasquines/citizai/pull/13), [#38](https://github.com/Pasquines/citizai/pull/38)
- Smaller fixes: [#2](https://github.com/Pasquines/citizai/pull/2), [#3](https://github.com/Pasquines/citizai/pull/3), [#5](https://github.com/Pasquines/citizai/pull/5), [#11](https://github.com/Pasquines/citizai/pull/11), [#17](https://github.com/Pasquines/citizai/pull/17), [#18](https://github.com/Pasquines/citizai/pull/18), [#19](https://github.com/Pasquines/citizai/pull/19), [#21](https://github.com/Pasquines/citizai/pull/21), [#22](https://github.com/Pasquines/citizai/pull/22), [#23](https://github.com/Pasquines/citizai/pull/23), [#24](https://github.com/Pasquines/citizai/pull/24), [#27](https://github.com/Pasquines/citizai/pull/27), [#29](https://github.com/Pasquines/citizai/pull/29), [#30](https://github.com/Pasquines/citizai/pull/30), [#31](https://github.com/Pasquines/citizai/pull/31), [#32](https://github.com/Pasquines/citizai/pull/32), [#33](https://github.com/Pasquines/citizai/pull/33), [#34](https://github.com/Pasquines/citizai/pull/34), [#37](https://github.com/Pasquines/citizai/pull/37), [#41](https://github.com/Pasquines/citizai/pull/41), [#44](https://github.com/Pasquines/citizai/pull/44), [#45](https://github.com/Pasquines/citizai/pull/45)
