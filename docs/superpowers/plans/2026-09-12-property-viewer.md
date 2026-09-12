# Property Viewer Implementation Plan

**Goal:** Deliver the approved simple local four-image viewer.
**Architecture:** Loopback Node server, plain browser UI, fixed Google API adapters, metadata-based candidate selection, persistent request caps.
**Tech Stack:** Node 24 built-ins, HTML/CSS/JavaScript, node:test.
**Spec:** docs/design.md
**Execution:** Inline in the authorized project directory; no existing git repository or application to isolate.

## Constraints
No login. Only loopback. No fabricated imagery, exports, archives or distribution. Distinct camera coordinates for side views. Preserve attribution. GBP 5 monthly maximum accepted, UK billing, no Cloud setup yet.

## Task 1: Core selection and usage enforcement
Files: lib/core.mjs, test/core.test.mjs.
- [ ] Write independent geographic fixtures: front south of house, left west, right east; repeated IDs and coordinates cannot supply side views.
- [ ] Test non-England/partial address rejection and corrupt/persisted monthly usage limits.
- [ ] Run node --test; verify missing implementation failures.
- [ ] Implement selectViews(target, panoramas), validateAddress(result), UsageLedger.reserve(sku).
- [ ] Run tests and verify expected results.

## Task 2: Google adapter and loopback server
Files: lib/google.mjs, server.mjs, test/server.test.mjs.
- [ ] Write HTTP integration tests for missing configuration, foreign origin/host, no secret disclosure, invalid input, and fixed static-file routing.
- [ ] Implement metadata candidate discovery, Google autocomplete/geocoding, signed image URLs, opaque local image handles, and quota reservation before outbound image fetches.
- [ ] Run tests with no Google credentials or paid calls.

## Task 3: Simple UI and setup
Files: public/index.html, public/app.js, public/style.css, public/terms.html, public/privacy.html, README.md, .env.example, .gitignore, start.ps1.
- [ ] Build one address form, keyboard-accessible suggestions, four image cards, missing-image/config/error states, Google attribution and terms/privacy links.
- [ ] Include optional heading adjustments for visual review.
- [ ] Document Cloud APIs, UK billing, GBP 5 alert versus actual quotas, key restrictions, signed requests, private credentials, limitations.
- [ ] Launch and inspect in browser; exercise missing-config state.
- [ ] Run complete tests and update AGENTS.md with actual state and remaining Cloud dependency.

