import { nanoid } from "nanoid";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return Response.json(
      { error: "Request body must be a JSON object" },
      { status: 400 }
    );
  }

  const { content, ttl_seconds, max_views } = body as Record<string, unknown>;

  if (content === undefined || content === null) {
    return Response.json({ error: "content is required" }, { status: 400 });
  }
  if (typeof content !== "string" || content.trim() === "") {
    return Response.json(
      { error: "content must be a non-empty string" },
      { status: 400 }
    );
  }

  if (ttl_seconds !== undefined) {
    if (!Number.isInteger(ttl_seconds) || (ttl_seconds as number) < 1) {
      return Response.json(
        { error: "ttl_seconds must be an integer >= 1" },
        { status: 400 }
      );
    }
  }

  if (max_views !== undefined) {
    if (!Number.isInteger(max_views) || (max_views as number) < 1) {
      return Response.json(
        { error: "max_views must be an integer >= 1" },
        { status: 400 }
      );
    }
  }

  const id = nanoid();
  const now = new Date();
  const expiresAt =
    typeof ttl_seconds === "number"
      ? new Date(now.getTime() + ttl_seconds * 1000)
      : null;

  try {
    await prisma.paste.create({
      data: {
        id,
        content,
        expiresAt,
        maxViews: typeof max_views === "number" ? max_views : null,
      },
    });
  } catch {
    return Response.json(
      { error: "Failed to create paste" },
      { status: 500 }
    );
  }

  const proto =
    request.headers.get("x-forwarded-proto") ??
    (request.url.startsWith("https") ? "https" : "http");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "localhost";
  const baseUrl = `${proto}://${host}`;

  return Response.json({ id, url: `${baseUrl}/p/${id}` }, { status: 201 });
}
