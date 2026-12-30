# Security policy

## Supported versions

Only the latest version on the `main` branch, which is what the live site runs, gets security fixes.

## Reporting a problem

Please do not open a public issue for a security problem. Use GitHub's **Report a vulnerability** button on the Security tab of this repository, which sends a private report. Include what you found, how to reproduce it and what an attacker could do with it.

You can expect a first reply within 7 days.

## What this project protects

- **Messages are not stored.** The API analyzes each message in memory and does not log or save it. Scan history lives only in the browser's `localStorage`.
- **Limits on the public API.** Bodies over 16 KB are refused, messages are capped at 2,000 characters, and each client can make 30 checks a minute. The rate limit is kept in memory per server instance.
- **No secrets in the repository.** API keys for the optional LLM layer are read from environment variables only. See `.env.example`.

## Scam messages are not security problems

If the tool calls a scam safe, or a real message a scam, that is a detection mistake, not a security problem. Please report it with the **Missed scam** or **False alarm** issue template.
