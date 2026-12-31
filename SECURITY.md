# Security policy

## Supported versions

Only the latest version on the `main` branch, which is what the live site runs, gets security fixes.

## Reporting a problem

Please do not open a public issue for a security problem. Use GitHub's **Report a vulnerability** button on the Security tab of this repository, which sends a private report. Include what you found, how to reproduce it and what an attacker could do with it.

You can expect a first reply within 7 days.

## What this project protects

- **Messages are not stored unless you ask.** By default the API checks each message in memory and forgets it. When "Save to my history" is on, only a masked copy is saved: phone numbers, codes, ids, emails and link paths are replaced before anything reaches the database, and saved scans are deleted after 30 days.
- **History is tied to a random browser id, not a person.** The browser sends a random id in the `X-Client-Id` header. The server stores only its SHA-256 hash, so a database dump does not reveal the ids, and nobody can list another browser's scans without its id.
- **Message text never reaches the logs.** The request log keeps the method, path, status and time only.
- **Links in a message are never opened.** The API finds them as text, and the website shows them as text, never as clickable links.
- **Limits on the public API.** Bodies over 16 KB are refused, messages are capped at 2,000 characters, and each client can make 30 checks a minute. The rate limit is kept in memory per server instance.
- **Locked-down browser access.** CORS allows only this site and its preview builds, and every answer carries security headers (a strict Content Security Policy, `nosniff`, no framing, no caching of API answers).
- **No secrets in the repository.** Database URLs and API keys for the optional LLM layer are read from environment variables only. See `.env.example`.

The full review, with what each risk is and how it is handled, is in [docs/security-review.md](docs/security-review.md).

## Scam messages are not security problems

If the tool calls a scam safe, or a real message a scam, that is a detection mistake, not a security problem. Please report it with the **Missed scam** or **False alarm** issue template.
