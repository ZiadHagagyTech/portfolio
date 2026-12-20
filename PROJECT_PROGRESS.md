# V2
- Existing public CSS/images and CMS retained. New separate admin/inbox.html.
- Counters use existing configured values; public forms use REST POST with 15s timeout. Timeout can mean unknown delivery; check inbox before retrying.
- Publish firebase-rules.json manually in Realtime Database Rules. Public create-only, validated fields; admin UID full access. No spam protection yet; App Check / rate limiting pending.
- Live Firebase, admin login, visual and button tests pending. Do not deploy as production-ready.

# V3
- Contact and evaluation use name-prefixed random 64-bit record keys with REST PUT. Existing create-only rules remain unchanged; no migration of old records. Names are visible in database keys and request URLs; avoid sharing database screenshots or request logs.
- Local mock tests cover key sanitization, repeated names, both paths, and HTTP failure. Live Firebase submission and admin tests remain pending.

# V4 — name-only folders
- New contact and evaluation records are stored at messages/<name>/submissions/<random 128-bit ID> and feedback/<name>/submissions/<random 128-bit ID>. The first-level key is the normalized name only; each submission remains independent, including duplicate names. People sharing a name share a folder, not an authenticated identity.
- The updated Firebase rules MUST be published before testing V4. Admin retains access; public visitors can only create validated individual new records, not read, delete or overwrite. Legacy layouts are preserved and readable by the admin; old frontend versions using the old paths will no longer submit after publishing V4 rules.
- Legacy records are not moved, renamed or deleted automatically. If the legacy key is already an exact name, new submissions can coexist alongside legacy fields. Other legacy keys remain as-is pending an explicit backup and migration.
- Admin inbox supports both old and new layouts; deletion of an individual record never removes an entire name folder.
- Public layout, CSS, images and CMS unchanged. Names with Firebase-forbidden key characters are rejected with a clear prompt.
- Local mocked submission tests and syntax checks performed; actual Firebase rules publishing, live submissions, login, and spam protection still pending. Do not claim production readiness.

# V5 — readable submission dates
- New contact and feedback keys are Cairo date/time (YYYY-MM-DD HH:mm:ss); if the exact same second is occupied, the client retries a nonrandom numeric suffix (2) through (5). The create-only rules prevent overwrites, even if all five keys are occupied. A timeout or other uncertain outcome is not retried automatically.
- Browser clock determines the readable key. Firebase server timestamp is requested in sentAt and validated; the admin inbox displays that receipt time in Cairo time. The old random keys and records without timestamps are not migrated or assigned invented dates.
- Publish the V5 firebase-rules.json before using the V5 forms. Old frontend versions will no longer submit under the V5 rules. Admin access and private reads remain unchanged. Predictable keys can reveal existence by probing create-only writes; actual record contents remain private under the rules. App Check / abuse controls still pending.
- No public UI, CSS, image, or CMS changes. Local syntax and mocked tests only; live Firebase publication and submissions remain to be verified.

# V6 — redesigned private admin inbox
- Responsive dark login and dashboard matching the public portfolio palette, with record counts, average rating, filtering, search, refresh, individual deletion and readable Cairo timestamps.
- Firebase configuration, UID authorization, session persistence, old/new record handling and existing database rules preserved. No public page, form, CSS, asset or original CMS change.
- Private records are cleared on logout/account change; refresh checks the active session before rendering. Firebase SDK loading failure displays a clear notice.
- Live Firebase administrator login, rules and anti-spam/hosting security checks remain pending; the visual and interaction tests use mock Firebase data, not real credentials.

# V6 CMS extension — 20 December 2026
- Replaced the rudimentary/Decap admin entry with a custom RTL responsive content dashboard plus the redesigned private inbox. V5 database rules and public contact/evaluation flow retained.
- Exported existing content into data/cms.json and data/cms-data.js with 621 editable static fields; shared editable lists for projects/categories/services/skills/FAQ/testimonials/media, per-section visibility, typed text, SEO fields and existing counters/URLs. Static design CSS, original images and inline CSS unchanged; public pages contain nonvisual binding markers and dynamic rendering, so exact pixel parity remains to be verified in a real browser.
- Existing project URLs/design templates retained; new projects use Landing/project.html derived from the original landing2 markup/styles. Project deletion/hiding affects public rendered lists/routes, but publicly committed source/history is not secret. Draft preview uses same page templates without submitting forms. Review import intentionally copies only name/comment, with a consent prompt.
- Added Cloudflare Worker (free-plan target) for Firebase ID-token signature + UID verification and restricted GitHub Contents access via secret fine-grained token. Atomic Git tree/commit and non-force ref update, revision conflict detection, validation and bounded image uploads; GitHub Pages publishes from branch. No live credentials or deployment configured yet.
- SETUP-AR.md includes one-time configuration and acceptance checklist. Locally tested schema, mocked GitHub publish/history/conflict, RSA-signed fixture auth, paths, image validation, all JS syntax, and preserved CSS/assets/rules. Chromium binary missing; no visual/browser/live account verification. Anti-spam/App Check and full security acceptance remain pending. Do not certify ready for production until live testing passes.
