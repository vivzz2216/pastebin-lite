import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { fetchAndIncrementPaste } from "@/lib/pasteService";

async function getEffectiveNow(): Promise<Date> {
  if (process.env.TEST_MODE === "1") {
    const headersList = await headers();
    const raw = headersList.get("x-test-now-ms");
    if (raw !== null) {
      const ms = Number(raw);
      if (Number.isFinite(ms)) return new Date(ms);
    }
  }
  return new Date();
}

export default async function ViewPastePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const now = await getEffectiveNow();

  const paste = await fetchAndIncrementPaste(id, now);

  if (paste === null) {
    notFound();
  }

  return (
    <main>
      <h1>Paste</h1>

      <pre id="paste-content">{paste.content}</pre>

      <dl id="paste-meta">
        <dt>Remaining views</dt>
        <dd id="remaining-views">
          {paste.remaining_views === null ? "unlimited" : paste.remaining_views}
        </dd>

        <dt>Expires at</dt>
        <dd id="expires-at">
          {paste.expires_at === null ? "never" : paste.expires_at}
        </dd>
      </dl>

      <p>
        <a href="/">Create another paste</a>
      </p>
    </main>
  );
}
