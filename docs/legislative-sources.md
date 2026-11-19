# Official legislative data

The UI reads validated legislative database records, never AI bill suggestions.
Official API requests may import records on demand; HTML scraping and all
scheduled imports belong exclusively in GitHub Actions. No Replit timer or
application startup crawler runs these scripts.

## Federal imports

Congress.gov API v3 supplies identifiers, official titles, sponsors, latest
actions and official summaries. `CONGRESS_API_KEY` is a Replit Secret. Results
are persisted before reading them back. List imports are reused for six hours.
Failed requests do not advance a successful-import timestamp.

The documented API has bill list and exact-number endpoints, not unrestricted
keyword search. Keyword search therefore covers the imported database (initially
250 recently updated current-Congress records); it must not be described as a
complete search of Congress.gov. Exact bill-number requests retrieve the official
record from the current Congress. Delegate filters retrieve the current official
member and sponsored-legislation list for DC, PR, GU, VI, MP and AS. These are
federal bills, not the local legislature's bills. Sponsored imports currently
cover up to 250 records and exclude cosponsored-only bills.

Sources: https://api.congress.gov/ and the Library of Congress API documentation.
No Gemini calls are made for these features. Official summaries may be absent.

## DC Council

LIMS v2 documentation: https://lims.dccouncil.gov/api/APIDocument
and https://lims.dccouncil.gov/api/help/index.html .

The API requires a developer bearer token obtained through LIMS registration.
Use the Replit Secret `DC_LIMS_API_KEY` for on-demand imports. Never embed the key
in a URL or repository. This is not needed in GitHub because DC imports run only
on demand in the app.

`SearchLegislation` uses the documented `keyword`, `rowLimit`, `offSet` request
fields. Blank-query local browsing uses `LatestLaws/100`. Search titles, status,
introducers and introduction dates come from the API; absent descriptions,
source-modification dates and actions stay absent. Provenance links use the
official legislation number, not a guessed numeric ID. Each query imports at
most 100 matches and the UI explicitly identifies this partial coverage.

Live validation retrieved housing legislation, official status and introducers
with the configured development token. Without a token or during an outage,
previous records keep their original retrieval dates and the UI discloses the
failed refresh.
