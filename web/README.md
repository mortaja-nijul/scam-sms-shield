# Scam SMS Shield website (version 2)

Next.js 16, TypeScript and Tailwind CSS. It talks to the FastAPI service in `../backend`.

```bash
npm install
cp .env.example .env.local   # set NEXT_PUBLIC_API_URL
npm run dev                  # http://localhost:3000
```

| Command                | What it does                  |
| ---------------------- | ----------------------------- |
| `npm run lint`         | ESLint with the Next.js rules |
| `npm run typecheck`    | TypeScript without building   |
| `npm run format:check` | Prettier                      |
| `npm test`             | Vitest unit tests             |
| `npm run build`        | Production build              |
