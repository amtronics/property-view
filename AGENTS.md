# GoogleAPI project instructions

## Purpose and current scope
- Display only Satellite and one Street View card. Satellite has a red pin at the geocoded address coordinate (not a verified property boundary). Street View controls are Move left/right, which switch to verified distinct camera positions along the street, and Pan left/right, which rotate the camera at the current position. Side image requests and their quota usage are deferred until Move is pressed.
- Build an admin tool that accepts a residential address in England and displays two real Google images: one pinned satellite image and one Street View image with controls for moving between distinct camera positions.
- The user prefers the front, left, and right views to look toward the house from different real positions along the street. Rotating a single panorama is not an equivalent substitute.
- Verify distinct panorama locations and relevant views. If suitable imagery is missing, show an explicit unavailable state; never fabricate imagery or promise coverage.
- Current scope is obtaining and displaying images to the admin. Website/admin-panel integration may follow later. Do not add worker messaging, distribution, job acceptance, or downloading workflows.
- Preserve required Google/provider attribution. Imagery cannot guarantee that a property location remains anonymous.

## Collaboration
- Communicate with the user in English.
- Ask about material unresolved preferences instead of assuming them. Avoid asking again about decisions already recorded here.
- Maintain this AGENTS.md as confirmed requirements and decisions evolve. Distinguish approved requirements from proposals and actual setup from intended setup.
- The user approved the local browser application design and later simplified it on 2026-09-12. Keep it very simple: address input (Google suggestions welcome), one satellite card, and one controllable Street View card. No usernames, passwords or login. Bind only to loopback; public hosting is not authorized. Implementation is authorized; do not ask for the same design approval again.

## Google Cloud and cost constraints
- The user explicitly confirmed that paid usage up to GBP 5 per month is acceptable, while preferring Google's free allowances. This is the approved monthly spending constraint, not a configured or guaranteed hard cap. Do not authorize spending above this amount.
- A Google Cloud budget alert does not stop usage or billing. Explain this distinction before setup. Combine appropriate available API quotas with application request limits and usage monitoring; do not promise an absolute monetary cap from alerts or quotas.
- The monthly budget period, acceptance of paid usage up to GBP 5, and billing country are confirmed; do not ask again. The user said England, which corresponds to United Kingdom for the billing country. Confirm the actual account configuration during setup. Do not accept a setup that silently permits spending above the approved constraint; explain any remaining enforcement limitations.
- Do not request passwords, API keys, signing secrets, payment details, or other credentials in chat. Keep secrets outside source control and browser code.
- Restrict API keys to the required APIs and appropriate deployment environment; perform URL signing on the server.

## Current implementation and verified setup (12 September 2026)
- Canonical GitHub repository: https://github.com/StreetHello/property-view. The repository was transferred to the StreetHello organization and renamed to property-view.
- Local application built and running on loopback port 4317. No npm installation required. Start with start.ps1 or the Node command in README.md.
- Continue all work in this single implementation conversation. The originating conversation is archived; do not resume a parallel question or execution flow.
- Correct Chrome Google account: GutterCrew. Preserve authuser=1 in direct Cloud navigation and verify the account before mutations; omitted account parameters can load the other account.
- Dedicated Cloud project: GutterCrew Property View (guttercrew-property-view). Use it; do not create duplicates. Ignore the automatically created My First Project.
- User explicitly accepted Google Cloud trial terms and privately completed billing/identity verification. The project is linked to trial billing with approximately GBP 220.76 credit and 90 days initially available. Full pay-as-you-go is NOT activated; do not activate it.
- Verified monthly project budget: GutterCrew monthly GBP 5, amount GBP 5, actual-cost alerts at 50/90/100 percent, billing admin/user email delivery. This is alerts-only. The console's spend-cap preview excludes Maps.
- All required APIs individually verified enabled: Geocoding API, Maps Static API, Street View Static API, Places API (New).
- Key GutterCrew local property viewer is restricted to exactly those four APIs and this network's current public outbound IP. Both persisted restrictions were verified. If the network IP changes, update its restriction; do not remove restrictions to bypass errors.
- Existing key and URL signing secret are saved privately in ignored .env. Never print them, copy them to chat, or include them in browser code. Only static image endpoints are signed; signing Geocoding requests caused a real 403 and was corrected with a regression test.
- Geocoding quota page showed Adjustable: No and disabled Edit quota. No lowered Google Cloud quotas or guaranteed GBP 5 monetary hard cap are claimed. Keep the trial un-upgraded and retain local request limits below free SKU allowances. Other account usage can consume shared allowances.
- Persistent local monthly caps: 500 geocodes, 500 satellite images, 1500 Street View images, 2000 autocomplete requests. Requests are reserved before sending, including failures/reloads. Counters persist across restart and fail closed if corrupt/unwritable. Do not delete/reset the ledger to bypass caps.
- Metadata probes are bounded. Panorama IDs and camera positions must differ, headings point toward the geocoded target, and unsuitable/missing sides are unavailable. Only Google-attributed collection candidates are accepted; contributor panoramas were observed returning an entrance view despite the outdoor filter. This conservative filter can reduce coverage and does not prove line of sight or the correct house.
- Twelve automated tests passed. Live Google autocomplete/geocoding, the satellite marker, and the single Street View card were verified in the browser for the public Charles Dickens Museum address, 48 Doughty Street, London. This is a demonstration, not a user-supplied property address. Dates can differ when moving between viewpoints. Always visually verify the house.
- No image archive or address history. Google attribution remains intact. Private image handles expire and are removed after fifteen minutes. Local terms/privacy pages exist; public deployment remains outside scope.
- ChatGPT Pet was requested closed, but no separately targetable window was found. It has not been closed. Do not close the entire chat app or end the voice call as a substitute.

## Official references
- https://developers.google.com/maps/documentation/streetview/request-streetview
- https://developers.google.com/maps/documentation/streetview/metadata
- https://developers.google.com/maps/documentation/streetview/overview
- https://developers.google.com/maps/documentation/streetview/policies
- https://developers.google.com/maps/documentation/maps-static/start
- https://developers.google.com/maps/api-security-best-practices
- https://developers.google.com/maps/billing-and-pricing/pricing
- https://developers.google.com/maps/billing-and-pricing/manage-costs
- https://cloud.google.com/maps-platform/terms
