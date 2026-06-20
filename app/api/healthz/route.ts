import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    return Response.json(
      { ok: false, error: "Database unreachable" },
      { status: 503 }
    );
  }

  return Response.json({ ok: true });
}
