# Security test report (Phase 4, Row 18)

## Part A: auth and webhooks

Checked 27 Nov 2026 on loop/phase4. Every key and secret below is generated per test run or is a fixed test constant; no real key was read.

### Tests added

`backend/tests/auth/security_test.go`

`TestMiddlewareRejectsForgedTokens` runs the real `auth.Middleware` with a `JWTVerifier` pinned to a test issuer and a trusted kid. Each case shows what the middleware returns:

| case | result | what it proves |
|---|---|---|
| valid session token | 200 | the baseline passes |
| wrong issuer | 401 | issuer pinning holds through the middleware |
| expired | 401 | expiry is enforced |
| no expiry claim | 401 | a token without `exp` is refused |
| alg none | 401 | unsigned tokens are refused |
| HS256 signed with the public key | 401 | no key confusion |
| RS512 instead of RS256 | 401 | only RS256 is accepted |
| signed by an unknown key under the trusted kid | 401 | the signature is checked against the trusted key |
| unknown kid | 401 | an unknown signing key is refused |
| empty header, `Bearer ` with no token, `Bearer` alone, lowercase `bearer`, `Basic` scheme | 401 | only an exact `Bearer <token>` is read |
| two segments, not base64 | 401 | malformed tokens are refused |

`TestClerkWebhookSignature` runs the real Clerk (Svix) webhook. It checks that a valid signature is accepted (200). A missing signature header, a signature made with another secret, and a body changed after signing are each refused (403), and nothing is written to the profile store.

`backend/tests/subscription/security_test.go`

`TestRevenueCatWebhookAuthorization` posts the repo fixture `tests/entitlement/testdata/initial_purchase.json` to the real RevenueCat webhook. The configured header is accepted (200). A missing header, a wrong secret, the secret without its `Bearer` scheme, the secret with a trailing space, and a prefix of the secret are each refused (403), and nothing is written.

The new tests reuse the package helpers (`svixSign`, `postWebhook`, `testSecret`, `newFakeStore`, `newMux`, `webhookAuth`). No helper was copied.

Already covered before this row and not repeated: issuer pinning and non-session token types on the verifier (`TestVerifierPinsIssuerAndRejectsNonSessionTokens`), the JWKS cache and rotation (`internal/auth/jwks_test.go`, `clerk_verifier_test.go`), RevenueCat secret rotation, the unconfigured secret answering 503, replay and ordering (`tests/subscription`), and an invalid bearer token on all 96 protected routes (`tests/authz_routes_test.go`).

### Secrets scan

- `node scripts/secrets-scan.mjs`: 1104 files checked, no findings.
- A pattern search of tracked files for `sk_live_`, `sk_test_`, `pk_live_`, `pk_test_`, `rk_live_`, `AKIA…`, private key blocks, `whsec_…`, RevenueCat `appl_` and `goog_` keys, Google `AIza…` keys and `sk-ant-` found no real key. The hits, masked:
  - Placeholders in docs: `DEPLOY.md:86` and `:321` (`sk_live_REPL****`, `pk_live_REPL****`), `DEPLOYMENT_SECURITY.md:192`, `TESTFLIGHT.md:83`, `:105` and `:299`, `docs/ENV_SHEET.md:29`, `:32` and `:79`.
  - The local dev compose value `backend/docker-compose.dev.yml:44` (`sk_test_loca****`, a fixed local fake).
  - Test constants: `backend/internal/auth/clerk_verifier_test.go:24`, `profile_delete_test.go:75` and `:82`, `backend/tests/auth/auth_test.go:339`, `backend/tests/authz_routes_test.go:310`, `backend/tests/config/config_test.go:26`, and app tests in `src/__tests__` (analytics, buildScripts, debugCapture, requiredEnv, secretsPosture).
  - Prefix checks in scripts: `scripts/assert-build-env.mjs`, `scripts/preflight.mjs`, `scripts/secrets-scan.mjs`, and a comment in `eas.json:33`.
- `node_modules` and git ignored files (including `backend/.env`) were not scanned.

### Open findings

- The RevenueCat webhook authenticates with a shared Authorization header, not a signature over the body. A body changed in transit with the right header is accepted, so "body changed after signing" cannot be tested for this webhook. The handler's comment in `backend/internal/subscription/subscription.go` names this; the containment is TLS, the replay guards and secret rotation. Owner check pending.
- Not done in part A: rate limits, injection fuzzing, upload limits, SSRF, headers, govulncheck and npm audit. Injection is part B, upload limits, SSRF and headers are part C, and govulncheck and npm audit are under Dependency audit. Rate limits are still open.

## Part B: injection

Checked 27 Nov 2026 on loop/phase4 against the local test database (Row 18b step 1).

### Routes that take a string

These are the 67 routes in `backend/tests/authz_routes_test.go` that read a string from the path, the query or the JSON body, with the 169 string inputs fuzzed. Routes that read no string are left out: they take no input, only numbers, or an empty body. Examples are `GET /api/profile`, `GET /api/export`, `DELETE /api/profile`, `POST /api/gym/streak/freeze` and the consent routes. The webhooks are covered by part A. `{id}` is filled with a row the owner made through the API, except the scan session and the insight, which no route creates without a paid AI call; those get a well-formed unknown id.

| route | string inputs fuzzed |
|---|---|
| `PATCH /api/profile` | body `display_name`, `avatar_url` |
| `POST /api/onboarding` | body `sex`, `height_unit`, `weight_unit`, `activity_level`, `goal`, `body_type`, `cuisines.0`, `dietary_requirements.0` |
| `PATCH /api/onboarding/preferences` | body `cuisines.0`, `dietary_requirements.0` |
| `PUT /api/goals` | body `weight_goal`, `weight_unit`, `activity_level`, `source` |
| `POST /api/body-weight` | body `date`, `unit`, `notes` |
| `DELETE /api/body-weight/{id}` | path `id` |
| `GET /api/food/logs` | query `date`, `from`, `to`, `status`, `meal_type` |
| `POST /api/food/logs` | body `date`, `meal_type`, `food_name`, `brand`, `barcode`, `unit`, `source` |
| `GET /api/food/logs/{id}` | path `id` |
| `PATCH /api/food/logs/{id}` | path `id`; body `date`, `meal_type`, `food_name`, `brand`, `barcode`, `unit`, `source` |
| `DELETE /api/food/logs/{id}` | path `id` |
| `GET /api/food/summary` | query `date` |
| `GET /api/food/days` | query `from`, `to` |
| `POST /api/food/quick-add` | body `meal_type`, `date`, `label` |
| `GET /api/food/search` | query `q` |
| `GET /api/food/barcode/{barcode}` | path `barcode` |
| `GET /api/food/portion-memory` | query `food_name` |
| `POST /api/food/saved` | body `food_name`, `brand`, `barcode`, `serving_unit` |
| `DELETE /api/food/saved/{id}` | path `id` |
| `GET /api/gym/sessions` | query `from`, `limit` |
| `POST /api/gym/sessions` | body `date`, `name`, `notes` |
| `PATCH /api/gym/sessions/{id}` | path `id`; body `date`, `name`, `notes` |
| `DELETE /api/gym/sessions/{id}` | path `id` |
| `POST /api/gym/sessions/{id}/complete` | path `id` |
| `POST /api/gym/sessions/{id}/exercises` | path `id`; body `name`, `weight_unit`, `notes` |
| `PATCH /api/gym/exercises/{id}` | path `id`; body `name`, `weight_unit`, `notes` |
| `DELETE /api/gym/exercises/{id}` | path `id` |
| `GET /api/gym/exercises/{id}` | path `id` |
| `GET /api/gym/last-logged/{exercise_id}` | path `exercise_id` |
| `GET /api/gym/templates/{id}` | path `id` |
| `POST /api/gym/templates` | body `name`, `exercises.0.exercise_id`, `exercises.0.planned_weight_unit` |
| `PATCH /api/gym/templates/{id}` | path `id`; body `name` |
| `DELETE /api/gym/templates/{id}` | path `id` |
| `POST /api/gym/templates/{id}/exercises` | path `id`; body `exercise_id`, `planned_weight_unit` |
| `PATCH /api/gym/template-exercises/{id}` | path `id`; body `planned_weight_unit` |
| `DELETE /api/gym/template-exercises/{id}` | path `id` |
| `POST /api/gym/calories/preview` | body `exercise_id` |
| `GET /api/gym/progress/{exercise_name}` | path `exercise_name`; query `limit` |
| `PUT /api/gym/schedule` | body `schedule.0.template_id` |
| `PUT /api/gym/schedule/{day}` | path `day`; body `template_id` |
| `GET /api/energy-balance` | query `date` |
| `GET /api/energy-balance/week` | query `end` |
| `GET /api/integrations/{provider}/connect` | path `provider` |
| `POST /api/integrations/{provider}/sync` | path `provider` |
| `DELETE /api/integrations/{provider}` | path `provider` |
| `GET /api/integrations/{provider}/callback` | path `provider`; query `code`, `state` |
| `POST /api/scan` | body `image_base64`, `mime_type` |
| `POST /api/scan/confirm` | body `date`, `meal_type`, `food_name`, `unit`, `scan_session_id` |
| `POST /api/scan/correction` | body `scan_session_id`, `food_name_original`, `food_name_corrected`, `macro_source_original`, `correction_type` |
| `POST /api/scan/feedback` | body `scan_session_id`, `rating` |
| `POST /api/scan/pipeline` | body `image_base64`, `mime_type`, `date`, `meal_type`, `images.0.mime_type`, `images.0.angle` |
| `POST /api/scan/label` | body `image_base64`, `mime_type` |
| `GET /api/recipes/{id}` | path `id` |
| `POST /api/recipes` | body `name`, `description`, `ingredients.0.food_name` |
| `PATCH /api/recipes/{id}` | path `id`; body `name`, `description`, `ingredients.0.food_name` |
| `DELETE /api/recipes/{id}` | path `id` |
| `POST /api/recipes/{id}/log` | path `id`; body `meal_type`, `date` |
| `POST /api/saved-meals` | body `name`, `meal_type`, `items.0.food_name` |
| `POST /api/saved-meals/{id}/log` | path `id`; body `meal_type`, `date` |
| `DELETE /api/saved-meals/{id}` | path `id` |
| `POST /api/analytics/events` | body `events.0.name`, `events.0.session_id`, `events.0.client_ts` |
| `POST /api/feedback` | body `category`, `message`, `app_version`, `device_model` |
| `POST /api/push/token` | body `token`, `platform` |
| `DELETE /api/push/token` | body `token` |
| `POST /api/debug-reports` | body `client_id`, `created_at`, `title`, `notes`, `severity`, `kind`, `area`, `trigger`, `route`, `app_version`, `build_number` |
| `POST /api/ai/query` | body `question` |
| `POST /api/ai/insights/{id}/dismiss` | path `id` |

### Test

`backend/tests/security/injection_pg_test.go`, `TestPG_StringInputsResistInjection`. It mounts the routes as `cmd/server` does, with real Postgres stores, behind the real `auth.Middleware` and `auth.EnsureProfile`. The rate limiter and entitlement gate are left out because they are not string inputs. The AI, scan and integration clients get no keys, so they refuse before any network call, and food search points at a local server. Every input above is sent each payload, one input at a time, as the seeded owner with a signed token. Each request must:

- not answer 500;
- answer in the one envelope (`{"data": ..., "error": null}` or `{"data": null, "error": ...}`), or 204 or a redirect;
- leave the owner's row count in every table in `account.UserTables` unchanged when it is refused. An accepted payload is stored as plain data.

`seedOwner` and `signedTokens` are copied from `backend/tests/food` (the seventh copy, kept until a shared helper package is approved).

### Payloads

A single quote; `x' -- `; `' OR 1=1 --`; `' UNION SELECT id, email FROM profiles --`; `'; DROP TABLE food_logs; --`; a null byte (`a\x00b`); a 10,000 character string; right to left override characters with emoji; JSON breaking text (`"}],"x":{"`).

### Results

- 1,521 cases (169 inputs, 9 payloads) pass with `go test -race`.
- No payload changed a row on a refused request, ran as SQL, or dropped a table. All SQL in these handlers is parameterised, so no fix was needed.
- The null byte gets a 500 on 103 of the 169 inputs. Postgres refuses a NUL byte in a text value (invalid UTF8 byte sequence), and the handler reports that as a 500 such as "storage error" or "failed to create log", writing nothing. It is input validation, not injection, so it is parked. The test exempts only the 500 check for this payload; the envelope and row count checks still run. Fixing it means one shared guard: reject a NUL in the path, the query, `httpx.Decode` and the two direct decoders (debug reports, scan pipeline) with 400. Logged in KNOWN_ISSUES.md and OWNER_CHECKS_phase4.md.

## Part C: upload limits and SSRF

Checked 27 Nov 2026 on loop/phase4 against the local test database (Row 18b step 2).

### Upload routes

| route | size limit | accepted types | checks before the paid call |
|---|---|---|---|
| `POST /api/scan` | 24 MB body (413), 15 MB decoded image (413) | `mime_type` empty (sent as image/jpeg), image/jpeg, image/png, image/webp or image/heic, else 400; file bytes must be JPEG, PNG, WebP or HEIC (415) | consent, `image_base64` present, `mime_type`, `checkPhoto`, quota |
| `POST /api/scan/pipeline` | 24 MB body (413), 15 MB per decoded image (413), at most 3 images | same as `/api/scan`, per image | consent, `image_base64` present, Gemini key configured, then per image `mime_type`, angle and `checkPhoto`, then quota, capacity (503) |
| `POST /api/scan/label` | 24 MB body (413), 15 MB decoded image (413) | same as `/api/scan` | consent, `image_base64` present, `mime_type`, Gemini key configured, `checkPhoto`, quota |
| `POST /api/debug-reports` | 12 MB body (413) | no type: `image_base64` is stored as sent and never decoded on the server | `client_id` and `title` present |
| `POST /api/webhooks/clerk` | 1 MB body | JSON | Svix signature |
| every other JSON route | 20 MB body (`httpx.Decode`) | JSON | per handler |

OAuth token and activity responses from Strava and WHOOP are read through a 1 MB `io.LimitReader`.

### Outbound fetches

| client | host | timeout | part from the user | redirects |
|---|---|---|---|---|
| Food search, Open Food Facts (`internal/food/search.go`) | fixed `world.openfoodfacts.org` | 10 s | `q`, query escaped | default policy |
| Food search, USDA | fixed `api.nal.usda.gov` | 10 s | `q`, query escaped; the API key is in the query string | default policy |
| Barcode lookup, Open Food Facts | fixed | 10 s | barcode, path escaped into one segment | default policy |
| Photo scan, Gemini (`internal/scan/gemini.go`) | fixed Google host and model path | 30 s | image and `mime_type` in the JSON body only | default policy |
| Pipeline and label scan, Gemini (`internal/scan/pipeline/gemini.go`) | fixed Google host and model path | 30 s | image in the body; `mime_type` normalised | default policy |
| Insights, brief and Ask Lume, Gemini or Claude (`internal/ai/llm.go`) | fixed host; model from `GEMINI_MODEL` (server env) | 30 s, 60 s | the question in the body only | default policy |
| Clerk JWKS and user delete (`internal/auth`) | fixed `api.clerk.com` | 10 s | the user id from the verified token, path escaped | default policy |
| Strava and WHOOP (`internal/integrations`) | fixed hosts | 15 s | the OAuth `code` from the callback, as a form value | default policy |
| Apple Retention Messaging (`internal/retention/apple.go`) | sandbox or production base from server config | 10 s | none (the message id is server generated) | default policy |

No user-supplied string picks a scheme, a host or a port. User text only goes into escaped query values, one escaped path segment, or request bodies.

### Tests

`backend/tests/security/uploads_pg_test.go`. Both tests mount the routes with `newAPI` (shared with the injection test in the same package) and give it a fake Gemini key. Food search and the three Gemini clients go through a recording transport to a local stub that plays Gemini and Open Food Facts, so nothing reaches the network.

- `TestPG_UploadsAreBoundedAndTyped` (26 cases):
  - Refused, each in the one error envelope, never 500, with no outbound (paid) call and no change to the owner's row counts:
    - `text/html` and `application/pdf` as `mime_type` on the three scan routes (400)
    - an empty body and `{}` on the three scan routes and debug reports (400)
    - a body over the cap: the three scan routes 25 MB (413), debug reports 13 MB (413)
    - a 16 MB decoded image on the three scan routes (413)
    - bytes that are not an image on `/api/scan` (415)
  - Accepted: a valid 2x2 PNG on `/api/scan` (200), label (200) and pipeline (202), and a debug report with that screenshot (201).
- `TestPG_UserInputNeverChoosesAnOutboundHost`:
  - Five hostile values (a local trap server URL, `http://127.0.0.1:1/`, `http://169.254.169.254/latest/meta-data/`, `file:///etc/passwd`, a scheme-relative redirect target) are each sent into the 11 inputs that could reach a fetch: food search `q`, the barcode path, scan `mime_type` and `image_base64`, label `mime_type`, the pipeline angle, the Ask Lume question, profile `avatar_url`, a debug report `route`, the integration provider path, and the OAuth callback `code` and `state`.
  - No request answers 500 and the trap server is never reached.
  - Every recorded outbound call went to the configured stub base. The test also fails if no outbound call was made at all.

### Results and fix

- All size caps hold: 413, never 500.
- Gap found and fixed: the three scan routes sent any `mime_type` on to the paid Gemini call. `/api/scan` passed it through as is; pipeline and label sent it as image/jpeg. They now answer 400 `mime_type must be image/jpeg, image/png, image/webp or image/heic` through one check, `pipeline.SupportedMime` (`internal/scan/pipeline/gemini.go`), used in `internal/scan/scan.go` and `internal/scan/pipeline_handler.go`. An empty `mime_type` is still sent as image/jpeg, which is what the app sends.
- SSRF: no user input reached a fetch, so no fix was needed.

### Photo guards (steps 3 to 5 of row 18b)

Checked 30 Nov 2026. Step 3 pinned the security headers (`TestSecurityHeaders` in `backend/cmd/server/security_headers_test.go`); the photo guards are steps 4a to 5.

`POST /api/scan`, `POST /api/scan/label` and `POST /api/scan/pipeline` read the body through `decodeScanBody` (24 MB, `maxScanBody`), then run one shared guard, `checkPhoto` (`backend/internal/scan/scan.go`), before the quota check and any paid call. The pipeline route runs it on every image.

| refused photo | status |
|---|---|
| not base64 | 400 |
| decoded image over 15 MB (`maxImageBytes`) | 413 |
| JPEG or PNG header over the bitmap limit (20,000 per side, 40M pixels by default) | 413 |
| text bytes | 415 |
| GIF bytes | 415 |

- `TestLabel_PhotoGuards` (`backend/tests/scan_pipeline/label_guards_test.go`) and `TestPipeline_PhotoGuards` (`backend/tests/scan_pipeline/pipeline_guards_test.go`) share these five cases. The pipeline test adds a valid first image with a text second image (415). Each refusal makes no Gemini call, writes no row and uses no quota. Both accept an image at 15 MB, a small PNG and a HEIC signature, each costing exactly one of each.
- `TestPhotoScanGuards` (`backend/internal/scan/scan_body_internal_test.go`) covers the same guard on `/api/scan`, plus the body limit, an MP4 (415) and JPEG and WebP signatures (accepted).

### Open findings

- No outbound client sets `CheckRedirect`, so each follows up to 10 redirects to any host. `TestPG_OutboundRedirectIsFollowedToAnotherHost` (`backend/tests/security/redirect_pg_test.go`) pins this, using the real food search client settings and the real Gemini photo scan client through the recording transport. An upstream 302 is followed to a second host (localhost, against 127.0.0.1): food search arrives with its query string intact, where the USDA key lives, and the Gemini call arrives with its `x-goog-api-key` header. Go also copies `x-api-key` (Claude); it drops only `Authorization` and cookies on a host change. The test must be flipped when the guard lands. This would only matter if a trusted upstream or its TLS were compromised, since no user input chooses the host. The fix is a `CheckRedirect` that refuses another host on each client, which is a shared guard, so it is parked. Owner check pending.
- `checkPhoto` reads file signatures only, so a corrupt file that starts like a supported image still reaches Gemini. The daily AI quota bounds it.
- HEIC and WebP skip the bitmap check, because the server cannot read their headers. They are limited to 15 MB.
- Debug report screenshots are stored without a type or base64 check. They are never decoded on the server, and the route is test-build only.
- The Strava and WHOOP clients use a package-level `http.Client` that tests cannot inject. Their URLs are constants, and without `INTEGRATION_ENCRYPTION_KEY` the routes answer 503 before any call, so they are covered by reading the code, not by the stub.

## Dependency audit

Checked 30 Nov 2026 on loop/phase4 (Row 18c). No app package version was changed, and Jest stays at ~29.7.0.

### govulncheck

Run 30 Nov 2026 from `backend/` with `govulncheck ./...`: govulncheck v1.10.0, vulnerability database updated 24 Nov 2026, Go 1.26.5. Node 22.23.5 was selected with nvm (the machine default is 24.16.0); govulncheck does not use Node.

18 reachable findings: 17 in the Go standard library and 1 in `golang.org/x/text`. Every one has a fixed version. Go 1.26.11 covers the standard library findings and `golang.org/x/text` v0.41.0 covers the other.

| ID | finding | found in | fixed version |
|---|---|---|---|
| GO-2026-6859 | HTTP/1 server crash due to MaxBytesReader header race in net/http | net/http@go1.26.5 | yes, go1.26.11 |
| GO-2026-6809 | Distrust compromised intermediate certificates in crypto/x509 | crypto/x509@go1.26.5 | yes, go1.26.10 |
| GO-2026-6629 | Panic parsing crafted input in x/text/secure/precis in golang.org/x/text | golang.org/x/text@v0.39.0 | yes, v0.41.0 |
| GO-2026-6617 | HTTP/2 server crash due to HPACK encoder race in net/http | net/http@go1.26.5 | yes, go1.26.9 |
| GO-2026-6613 | HTTP/1 server connection desynchronization after 2xx CONNECT response in net/http | net/http@go1.26.5 | yes, go1.26.9 |
| GO-2026-6612 | Double flow control refund on HTTP/2 server streams in net/http | net/http@go1.26.5 | yes, go1.26.9 |
| GO-2026-6611 | Excessive CPU consumption from repeated initial window changes in net/http | net/http@go1.26.5 | yes, go1.26.9 |
| GO-2026-6610 | HTTP/2 transport accepts malformed framing-related headers in net/http | net/http@go1.26.5 | yes, go1.26.9 |
| GO-2026-6608 | Memory limit bypass when parsing MIME headers in net/textproto, mime/multipart | net/textproto@go1.26.5 | yes, go1.26.9 |
| GO-2026-6607 | Reject malformed ECH outer extension references in crypto/tls | crypto/tls@go1.26.5 | yes, go1.26.9 |
| GO-2026-6605 | HTTP/1 client connection desynchronization after CONNECT rejection in net/http | net/http@go1.26.5 | yes, go1.26.9 |
| GO-2026-6603 | HTTP/2 server memory exhaustion due to Trailer headers in net/http | net/http@go1.26.5 | yes, go1.26.9 |
| GO-2026-6218 | Avoid quadratic complexity in resolvePath in net/url | net/url@go1.26.5 | yes, go1.26.6 |
| GO-2026-6090 | Limit handshake messages we are willing to accept post-handshake in crypto/tls | crypto/tls@go1.26.5 | yes, go1.26.6 |
| GO-2026-6089 | Apply ReadHeaderTimeout when doing unencrypted HTTP/2 check in net/http | net/http@go1.26.5 | yes, go1.26.6 |
| GO-2026-6088 | Add recursion depth guard during decode in encoding/xml | encoding/xml@go1.26.5 | yes, go1.26.6 |
| GO-2026-5972 | Enforce maximum recursion depth in encoding/asn1 | encoding/asn1@go1.26.5 | yes, go1.26.6 |
| GO-2026-5026 | Invoking failure to reject ASCII-only Punycode-encoded labels in golang.org/x/net/idna | net/http@go1.26.5 | yes, go1.26.6 |

6 more findings are not reachable: GO-2026-6609, GO-2026-6604 (Windows only) and GO-2026-5942 in imported packages, and GO-2026-6600, GO-2026-6599 and GO-2026-6091 in required modules.

Reachable means govulncheck found a call path, not that an exploit was shown. The scan used the Go version on this machine; `backend/Dockerfile` builds on the floating `golang:1.26-bookworm` tag, so an image may contain another 1.26 patch release.

#### After the upgrade (Row 18c step 2)

30 Nov 2026. Go 1.26.5 before, 1.26.11 after: Homebrew's Go is still 1.26.5 (it only offers 1.27.4), and the `go 1.26.11` line in `backend/go.mod` makes it use the official 1.26.11 toolchain in `backend/`. `golang.org/x/text` went from v0.39.0 to v0.41.0, which requires `golang.org/x/sync` v0.22.0 (was v0.21.0). No other module changed.

| | before | after |
|---|---|---|
| reachable findings | 18 | 0 |
| findings in imported packages or required modules, not called | 6 | 0 |

`govulncheck ./...` (v1.10.0, database updated 24 Nov 2026) answers "No vulnerabilities found". A scan of the built `cmd/server` binary (Go 1.26.11) answers the same. Run it from `backend/`: started from the repo root, it uses Go 1.26.5 and reports the 17 standard library findings again. `go build ./...` is clean and `go test -race -count=1 ./...` on local Postgres passes: 45 packages ok, 12 without test files, none failed. The table above is the result before the upgrade.

### npm audit

`npm audit` lists 49 affected packages: 1 critical, 14 high and 34 moderate. `npm audit --omit=dev` lists 44 (1 critical, 14 high, 29 moderate). Nothing was fixed. This is npm's dependency list, not a check of what ships in the app bundle.

"Safe fix" is what npm reports: `yes` means `npm audit fix` can resolve it without a breaking change (27 packages), `no` means the only fix offered is a breaking one (22 packages). Some of those are wrong for this app: `expo@52.0.49` and `@clerk/clerk-expo@2.19.11` would be downgrades (56.0.17 and 2.19.42 are installed). No fix was tried, and `npm audit fix --force` must not be run.

| package | severity | source | safe fix |
|---|---|---|---|
| `shell-quote` | critical | GHSA-pqg4-j6r4-53mv | yes |
| `@expo/cli` | high | via @expo/config, @expo/config-plugins, @expo/inline-modules, @expo/metro-config, @expo/prebuild-config, glob, zod | yes |
| `@xmldom/xmldom` | high | 14 advisories | yes |
| `brace-expansion` | high | 6 advisories | yes |
| `browserslist` | high | 2 advisories | yes |
| `compression` | high | GHSA-vc2v-76pw-4v95 | yes |
| `decode-uri-component` | high | 2 advisories | no, offers expo-router@58.0.33 (major) |
| `expo-router` (direct) | high | via query-string | no, offers expo-router@58.0.33 (major) |
| `image-size` | high | 2 advisories | yes |
| `js-yaml` | high | 2 advisories | yes |
| `nanoid` | high | GHSA-2v37-7h3g-55p8 | yes |
| `node-forge` | high | 21 advisories | yes |
| `query-string` | high | via decode-uri-component | no, offers expo-router@58.0.33 (major) |
| `source-map-js` | high | GHSA-68fv-2mgg-jv7q | yes |
| `zod` | high | GHSA-mrhx-c7xc-m3w5 | yes |
| `@clerk/clerk-expo` (direct) | moderate | via @clerk/clerk-js | no, offers @clerk/clerk-expo@2.19.11 (major) |
| `@clerk/clerk-js` | moderate | via @solana/wallet-adapter-base, @solana/wallet-adapter-react, @solana/wallet-standard | no, offers @clerk/clerk-expo@2.19.11 (major) |
| `@expo/config` | moderate | via @expo/config-plugins, glob | no, offers expo@52.0.49 (major) |
| `@expo/config-plugins` | moderate | via glob, xcode | no, offers expo@52.0.49 (major) |
| `@expo/fingerprint` | moderate | via glob, minimatch | no, offers expo@52.0.49 (major) |
| `@expo/inline-modules` | moderate | via @expo/config-plugins | yes |
| `@expo/local-build-cache-provider` | moderate | via @expo/config | no, offers expo@52.0.49 (major) |
| `@expo/metro-config` | moderate | via @expo/config, glob | yes |
| `@expo/prebuild-config` | moderate | via @expo/config, @expo/config-plugins | yes |
| `@solana-mobile/mobile-wallet-adapter-protocol-web3js` | moderate | via @solana/web3.js | yes |
| `@solana-mobile/wallet-adapter-mobile` | moderate | via @solana-mobile/mobile-wallet-adapter-protocol-web3js, @solana/wallet-adapter-base, @solana/web3.js | no, offers @clerk/clerk-expo@2.19.11 (major) |
| `@solana/wallet-adapter-base` | moderate | via @solana/web3.js | yes |
| `@solana/wallet-adapter-react` | moderate | via @solana-mobile/wallet-adapter-mobile, @solana/wallet-adapter-base, @solana/wallet-standard-wallet-adapter-react, @solana/web3.js | no, offers @clerk/clerk-expo@2.19.11 (major) |
| `@solana/wallet-standard` | moderate | via @solana/wallet-standard-wallet-adapter | yes |
| `@solana/wallet-standard-wallet-adapter` | moderate | via @solana/wallet-standard-wallet-adapter-base, @solana/wallet-standard-wallet-adapter-react | yes |
| `@solana/wallet-standard-wallet-adapter-base` | moderate | via @solana/wallet-adapter-base, @solana/web3.js | yes |
| `@solana/wallet-standard-wallet-adapter-react` | moderate | via @solana/wallet-adapter-base, @solana/wallet-standard-wallet-adapter-base | yes |
| `@solana/web3.js` | moderate | via jayson | no, offers @clerk/clerk-expo@2.19.11 (major) |
| `@typescript-eslint/eslint-plugin` (dev only) | moderate | via @typescript-eslint/type-utils, @typescript-eslint/utils | yes |
| `@typescript-eslint/parser` (dev only) | moderate | via @typescript-eslint/typescript-estree | yes |
| `@typescript-eslint/type-utils` (dev only) | moderate | via @typescript-eslint/typescript-estree, @typescript-eslint/utils | yes |
| `@typescript-eslint/typescript-estree` (dev only) | moderate | via minimatch | yes |
| `@typescript-eslint/utils` (dev only) | moderate | via @typescript-eslint/typescript-estree | yes |
| `baseline-browser-mapping` | moderate | GHSA-w5vr-8v7q-w6rv | yes |
| `expo` (direct) | moderate | via @expo/cli, @expo/config, @expo/config-plugins, @expo/fingerprint, @expo/local-build-cache-provider, @expo/metro-config | no, offers expo@52.0.49 (major) |
| `expo-sharing` (direct) | moderate | via @expo/config-plugins | no, offers expo-sharing@58.0.24 (major) |
| `expo-splash-screen` (direct) | moderate | via @expo/config-plugins | no, offers expo-splash-screen@58.0.15 (major) |
| `glob` | moderate | GHSA-3g3m-2fjr-6pw4; via minimatch | no, offers expo@52.0.49 (major) |
| `i18next` (direct) | moderate | GHSA-6jcc-5g8w-32mx | no, offers i18next@27.2.10 (major) |
| `jayson` | moderate | via stream-json, uuid | no, offers @clerk/clerk-expo@2.19.11 (major) |
| `minimatch` | moderate | GHSA-g3hv-75wg-m249 | no, offers expo@52.0.49 (major) |
| `stream-json` | moderate | 3 advisories | no, offers @clerk/clerk-expo@2.19.11 (major) |
| `uuid` | moderate | GHSA-w5hq-g745-h8pq | no, offers expo@52.0.49 (major) |
| `xcode` | moderate | via uuid | no, offers expo@52.0.49 (major) |

### npm audit fix attempt, 30 Nov 2026 (Row 18c)

Node 22.23.5, npm 10.9.9. Result: not applied. `npm audit fix` was run with `--package-lock-only` on a copy of `package.json` and `package-lock.json` outside the repo, after a dry run in the repo. It leaves `package.json` alone but moves `expo` (56.0.17 to 56.0.24), `expo-router` (56.2.11 to 56.2.22), `@clerk/clerk-expo` (2.19.42 to 2.20.4) and five other `@clerk/*` packages. That is outside the limit set for this step, so both files were left as they were. No direct dependency moves to a new major version and Jest stays at 29.7.0.

| | before | after |
|---|---|---|
| critical | 1 | 1 |
| high | 14 | 14 |
| moderate | 34 | 34 |
| total | 49 | 49 |

A trial on another copy updated only `shell-quote`, `@xmldom/xmldom`, `brace-expansion`, `browserslist`, `compression`, `image-size`, `js-yaml`, `nanoid`, `node-forge` and `source-map-js` (`npm update --package-lock-only`). It changed 22 lockfile entries, no `expo`, `expo-router`, `react-native` or `@clerk/*` package and no direct dependency, and left 39 findings: 0 critical, 6 high and 33 moderate. It was not applied and no tests were run on it.

The "fix available" text in npm's output differs between two audits of the same lockfile, so the safe fix column in the first audit above is a guide only.

Critical and high findings still open:

| package | severity | why it is open |
|---|---|---|
| `shell-quote` | critical | rejected with the rest of the `npm audit fix` result (see above); a targeted lockfile update can fix it |
| `@expo/cli` | high | the `npm audit fix` result moves it (56.1.21 to 56.1.27) along with `expo`; updating it alone was not tried |
| `@xmldom/xmldom` | high | rejected with the rest of the `npm audit fix` result (see above); a targeted lockfile update can fix it |
| `brace-expansion` | high | rejected with the rest of the `npm audit fix` result (see above); a targeted lockfile update can fix it |
| `browserslist` | high | rejected with the rest of the `npm audit fix` result (see above); a targeted lockfile update can fix it |
| `compression` | high | rejected with the rest of the `npm audit fix` result (see above); a targeted lockfile update can fix it |
| `decode-uri-component` | high | no safe fix without a breaking change: npm offers only `expo-router@58.0.33` |
| `expo-router` | high | no safe fix without a breaking change: npm offers only `expo-router@58.0.33` |
| `image-size` | high | remained after the trial targeted update, so a lockfile update inside the current ranges does not clear it |
| `js-yaml` | high | rejected with the rest of the `npm audit fix` result (see above); a targeted lockfile update can fix it |
| `nanoid` | high | rejected with the rest of the `npm audit fix` result (see above); a targeted lockfile update can fix it |
| `node-forge` | high | rejected with the rest of the `npm audit fix` result (see above); a targeted lockfile update can fix it |
| `query-string` | high | no safe fix without a breaking change: npm offers only `expo-router@58.0.33` |
| `source-map-js` | high | rejected with the rest of the `npm audit fix` result (see above); a targeted lockfile update can fix it |
| `zod` | high | remained after the trial targeted update, which did not include it; npm offers 4.6.7, a new major for this transitive package |

### npm lockfile update, 30 Nov 2026 (Row 18c follow-up)

Applied on Node 22.23.5: `npm update --package-lock-only shell-quote @xmldom/xmldom brace-expansion browserslist compression image-size js-yaml nanoid node-forge source-map-js`. `package.json` is unchanged. 22 entries in `package-lock.json` changed, none added or removed. No direct dependency, and no `expo`, `expo-router`, `react-native` or `@clerk/*` version moved. After `npm ci`: `npx tsc --noEmit` has 0 errors and `npx jest --ci` (Jest 29.7.0) passes 350 suites, 2190 tests and 4 snapshots.

| | before | after |
|---|---|---|
| critical | 1 | 0 |
| high | 14 | 6 |
| moderate | 34 | 33 |
| total | 49 | 39 |

High findings still open:

| package | why it is open |
|---|---|
| `@expo/cli` | it comes with `expo`; the fix seen in the `npm audit fix` attempt moved it along with `expo`, which was out of scope |
| `decode-uri-component` | no safe fix without a breaking change: npm offers only `expo-router@58.0.33` |
| `expo-router` | same, through `query-string` |
| `query-string` | same, through `decode-uri-component` |
| `image-size` | the update command did not move it from 1.2.1; the affected range is 0.6.3 to 2.0.2, and it comes in through `metro` |
| `zod` | not in this update; the fix is 4.6.6 or later, a new major for the installed 3.25.76 |
