import { fetchAndIncrementPaste } from "@/lib/pasteService";

function getEffectiveNow(request: Request): Date {
  if (process.env.TEST_MODE === "1") {
    const raw = request.headers.get("x-test-now-ms");
    if (raw !== null) {
      const ms = Number(raw);
      if (Number.isFinite(ms)) return new Date(ms);
    }
  }
  return new Date();
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const now = getEffectiveNow(request);

  const result = await fetchAndIncrementPaste(id, now);

  if (result === null) {
    return Response.json(
      { error: "Paste not found or no longer available" },
      { status: 404 }
    );
  }

  return Response.json(result);
}
