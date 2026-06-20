import { prisma } from "./prisma";

export interface PasteResult {
  content: string;
  remaining_views: number | null;
  expires_at: string | null;
}

type PasteRow = {
  id: string;
  content: string;
  view_count: number | bigint;
  expires_at: Date | null;
  max_views: number | bigint | null;
  created_at: Date;
};

/**
 * Atomically increments view count and returns paste if valid and not expired.
 */
export async function fetchAndIncrementPaste(
  id: string,
  now: Date
): Promise<PasteResult | null> {
  const rows = await prisma.$queryRaw<PasteRow[]>`
    UPDATE pastes
    SET    view_count = view_count + 1
    WHERE  id = ${id}
      AND  (expires_at IS NULL OR expires_at > ${now})
      AND  (max_views  IS NULL OR view_count < max_views)
    RETURNING id, content, view_count, expires_at, max_views, created_at
  `;

  if (rows.length === 0) return null;

  const row = rows[0];

  const viewCount =
    typeof row.view_count === "bigint"
      ? Number(row.view_count)
      : row.view_count;
  const maxViews =
    row.max_views === null
      ? null
      : typeof row.max_views === "bigint"
        ? Number(row.max_views)
        : row.max_views;

  const remainingViews = maxViews !== null ? maxViews - viewCount : null;
  const expiresAt = row.expires_at ? row.expires_at.toISOString() : null;

  return {
    content: row.content,
    remaining_views: remainingViews,
    expires_at: expiresAt,
  };
}
