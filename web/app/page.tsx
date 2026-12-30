import { apiBaseUrl } from "@/lib/config";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-6 px-6 py-24">
      <p className="text-brand text-sm font-semibold tracking-wide uppercase">Scam SMS Shield · version 2</p>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Is this SMS a scam?</h1>
      <p className="text-muted text-lg leading-8">
        Version 2 is being built phase by phase. The scanner, dashboard, history and education pages arrive in
        later phases.
      </p>
      <a
        href={`${apiBaseUrl()}/docs`}
        className="bg-brand text-brand-foreground w-fit rounded-lg px-5 py-3 font-semibold hover:opacity-90"
      >
        Open the API docs
      </a>
    </main>
  );
}
