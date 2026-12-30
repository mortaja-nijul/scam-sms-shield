# Security review (version 2)

This is a review of the version 2 API and website as of December 2026. It lists what someone could try, what stops them, and what is left. Each fix has a test, named in the last column.

## What the app holds

| Data | Where | How long |
| --- | --- | --- |
| The SMS someone pastes | API memory, for one request | Gone when the answer is sent |
| A masked copy of it, only when "Save to my history" is on | Database (SQLite locally, PostgreSQL in production) | 30 days, 200 scans per browser at most |
| A random browser id | The browser's `localStorage`; the server keeps only its SHA-256 | Until the person clears site data |
| Request logs | Host logs | Method, path, status and time only |

## Risks and how they are handled

| Risk | What could happen | What stops it | Test |
| --- | --- | --- | --- |
| A saved scan leaks an OTP, PIN or phone number | A database dump shows real codes | Masking runs before saving: phones, 4 to 8 digit codes, long numbers, mixed ids, emails and link paths are replaced | `test_history.py::test_masking` |
| One browser reads another's history | Private messages exposed | Every history query is filtered by the hashed id; ids are random UUIDs, 122 bits | `test_history.py::test_clients_never_see_each_other` |
| Someone floods `/analyze` | High bills, slow site | 30 calls a minute per address, 16 KB body cap, 2,000 character messages | `test_limits.py` |
| A caller fakes `X-Forwarded-For` to get a fresh limit | The rate limit stops working | Only the address our own proxy adds is used (Vercel's `X-Real-IP`, or the last `X-Forwarded-For` hop), and only when `TRUST_PROXY_HEADERS` is on | `test_limits.py::test_a_made_up_forwarded_for_entry_does_not_reset_the_limit` |
| Another website calls the API from a visitor's browser | Uses the API as if it were this site | CORS allows only this site and its `-nijul` preview builds, not every `*.vercel.app` site. There are no cookies, so even an allowed call carries no login | `test_api.py::test_cors_blocks_unknown_origins` |
| A scam message carries HTML or a script | Script runs on the site (XSS) | React prints the message as text; highlights are built from character offsets, never from HTML. The CSP blocks scripts from other sites as a second line | `scanner.test.tsx`, `e2e/a11y.spec.ts` |
| A scam link gets clicked from the result | Phishing | Links are listed as plain text, never as `<a>` tags, and the API never fetches them | `e2e/scan.spec.ts` |
| The site is put inside a frame on another site | Clickjacking | `X-Frame-Options: DENY` and `frame-ancestors 'none'` | `headers.test.ts`, `test_api.py::test_api_answers_carry_security_headers` |
| A shared computer or a proxy caches history answers | Someone else sees saved scans | API answers send `Cache-Control: no-store` | `test_api.py::test_api_answers_carry_security_headers` |
| A message ends up in logs | Private text kept by the host | The access log writes no bodies or query strings; validation errors do not echo the message | `test_api.py::test_empty_message_rejected` |
| A secret is committed | Keys leak | `.env` is ignored; only `.env.example` with empty values is in Git | `.gitignore` |
| A dependency has a known hole | Attack through a library | `pip-audit` and `npm audit` run in CI on every pull request | `ci.yml`, audit job |

## What is left

- **The rate limit is per server instance.** On Vercel each running copy keeps its own count, so a determined caller can get more than 30 a minute. A shared store (such as Redis) would fix this; for a free educational tool it is a fair trade.
- **Scripts allow `'unsafe-inline'`.** Next.js and the theme script run inline. A nonce-based policy would need every page to be rendered per request, which gives up static pages. Messages are never turned into HTML, so the risk this guards against is already closed elsewhere.
- **The browser id is a bearer value.** Anyone who copies it from `localStorage` can read that browser's history. It holds masked text only, and clearing site data starts a new history.
- **Detection mistakes are not security bugs.** A scam marked safe is reported with the issue templates, not as a vulnerability.
