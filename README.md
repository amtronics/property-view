# Property View
A simple local browser tool: enter an England house address, optionally choose a Google suggestion, and inspect a pinned satellite image and one controllable Street View image. Move controls switch between distinct candidate positions along the street; pan controls rotate the current view. No login. No installation of npm packages is needed.

## Run
Node.js 24 is available in the current Codex environment.
From this folder:
    node --env-file-if-exists=.env server.mjs
Then open http://127.0.0.1:4317
Alternatively run start.ps1 in PowerShell. Keep the process running while using the page.

## Google setup — not yet completed
Configured on 12 September 2026 in the GutterCrew account: dedicated GutterCrew Property View project, linked UK trial billing, GBP 5 monthly project budget with 50/90/100 percent email alerts, all four required APIs enabled, API key restricted to those APIs and the current outbound IP, and private .env credentials including the URL signing secret. Full pay-as-you-go has NOT been activated. The steps below are a setup reference, not outstanding instructions to repeat.

1. Sign in yourself at https://console.cloud.google.com/ and create a dedicated project for this tool.
2. Billing requires an account/payment method even when using free API allowances. Select United Kingdom and review the actual billing agreement yourself. A GBP 5 budget alert does NOT enforce a GBP 5 hard cap. Do not proceed assuming it does.
3. Enable Geocoding API, Maps Static API, Street View Static API, and Places API (New). Autocomplete is billed per request here; it does not use a session discount because selection resolves through Geocoding rather than a qualifying Place Details session.
4. Create an API key restricted to only those four APIs. All requests are server-side: restrict to the computer connection's public egress IP (not 127.0.0.1). If that IP changes, update the restriction. Do not remove restrictions to bypass errors.
5. In Google Maps Platform credentials obtain the URL signing secret. Disable unsigned Static Maps and Street View requests through their unsigned-request quotas where available. Our server signs these requests.
6. Create a GBP 5 monthly project budget with early notifications. Configure available API quotas conservatively. A practical starting target on a dedicated otherwise unused project is at most 10 geocodes, 10 satellite images, 30 Street View images and 50 autocomplete requests per day, using the daily quota controls available for each API. If an API offers only per-minute controls, those are not a daily or monetary cap. Confirm the actual available controls before enabling use; do not claim an account-wide hard cap.
7. Copy .env.example to .env on this computer and fill the values privately. Never paste keys, signing secrets, passwords or payment information in chat. Restart the server after editing .env.
8. Test one known property with coverage, one ambiguous address, and one address without suitable Street View. Check the actual house and attribution manually.

## Cost protection
The application reserves usage before each potentially billed request and persists counts in .data/usage.json. It stops at monthly caps of 500 Geocoding requests, 500 Static Maps images, 1500 Static Street View images and 2000 Autocomplete requests. These conservative counts are below current free monthly allowances for each SKU, assuming those allowances are not consumed elsewhere in the billing account. Failed requests and image reloads count locally too. Metadata probes are bounded and are currently free.
The counts roll over by UTC calendar month. They are request counters, not a financial ledger or account-wide cap. Other projects, credentials used elsewhere, changes in prices, deleting the ledger, multiple copies of this program, or billing-period differences are outside their protection. Do not reset/delete the usage file to evade a limit. Corrupt or unwritable counters stop requests.
The GBP 5 budget is alerts-only. The console spend-cap preview does not support Maps. Geocoding quotas were inspected and showed Adjustable: No, with Edit quota disabled; no reduced Cloud quotas are claimed. Protection currently relies on the un-upgraded trial, the restricted key, and conservative persistent local counters. A guaranteed account-wide GBP 5 hard cap has not been configured. Do not activate full pay-as-you-go or raise limits without revisiting this constraint.
Pricing: https://developers.google.com/maps/billing-and-pricing/pricing
Cost controls: https://developers.google.com/maps/billing-and-pricing/manage-costs

## Image behavior
Street View metadata queries find nearby panoramas. The tool samples a small bounded area, accepts only candidates whose attribution identifies Google collection imagery, removes duplicate panorama IDs and camera positions, and picks front/left/right cameras with headings toward the geocoded property. Left/right are relative to facing the house from the front camera. This is a geometric candidate selection, not proof of a facade, road connection or clear line of sight. A wrong geocode, tree, parked vehicle, rear road or private drive can affect results. Admin visual verification is required.
Missing side cameras stay unavailable; the program never fabricates images or labels rotation as another camera position. Look-left/right buttons only adjust the framing of the currently selected camera. Images are historical and not live. No 3D model is generated.
Raw images pass through the local server without pixel modifications, cropping, saving or an image cache. Google/provider attribution is preserved. Image links expire after fifteen minutes. Image fetch failures may require checking quotas in Cloud Console.

## Local security and limitations
Listens only on 127.0.0.1 and rejects foreign Host/Origin and cross-site requests. No user accounts, as requested. This is not suitable for exposing on a LAN or internet. Secrets never go to browser code. Only fixed Google endpoints are used, with opaque short-lived image handles.
No address history, image archive, worker messaging or distribution is built. Manual saving does not override Google's storage/export restrictions. Review https://cloud.google.com/maps-platform/terms .
Local terms/privacy pages are included; publish operator-specific publicly accessible policies before any deployment requiring them.

## Tests
    node --test
Tests use synthetic coordinates/addresses and local HTTP fixtures. They make no Google requests.
Twelve automated tests pass. Live testing verified autocomplete, geocoding, the satellite marker, and the single Street View card with Move left/right and Pan left/right controls at 48 Doughty Street, London (the Charles Dickens Museum). Candidate positions remain Google-attributed outdoor viewpoints. The first Baker Street test exposed a contributor image inside an entrance; contributor candidates are now excluded conservatively, which can reduce coverage. Quota and budget enforcement limitations are documented above.


