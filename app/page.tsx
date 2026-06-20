"use client";

import { useState, FormEvent } from "react";

interface CreateResult {
  id: string;
  url: string;
}

interface ErrorResult {
  error: string;
}

export default function HomePage() {
  const [content, setContent] = useState("");
  const [ttlSeconds, setTtlSeconds] = useState("");
  const [maxViews, setMaxViews] = useState("");
  const [result, setResult] = useState<CreateResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setResult(null);
    setError(null);
    setSubmitting(true);

    const body: Record<string, unknown> = { content };
    if (ttlSeconds.trim() !== "") {
      const n = parseInt(ttlSeconds, 10);
      if (!Number.isInteger(n) || n < 1) {
        setError("TTL seconds must be an integer >= 1");
        setSubmitting(false);
        return;
      }
      body.ttl_seconds = n;
    }
    if (maxViews.trim() !== "") {
      const n = parseInt(maxViews, 10);
      if (!Number.isInteger(n) || n < 1) {
        setError("Max views must be an integer >= 1");
        setSubmitting(false);
        return;
      }
      body.max_views = n;
    }

    try {
      const res = await fetch("/api/pastes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data: CreateResult | ErrorResult = await res.json();

      if (!res.ok) {
        setError((data as ErrorResult).error ?? "An error occurred");
      } else {
        setResult(data as CreateResult);
        setContent("");
        setTtlSeconds("");
        setMaxViews("");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main>
      <h1>Pastebin Lite</h1>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="content">Content</label>
          <br />
          <textarea
            id="content"
            name="content"
            rows={12}
            cols={80}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
            placeholder="Paste your content here..."
          />
        </div>

        <div>
          <label htmlFor="ttl_seconds">
            Expires after (seconds, optional)
          </label>
          <br />
          <input
            id="ttl_seconds"
            name="ttl_seconds"
            type="number"
            min={1}
            step={1}
            value={ttlSeconds}
            onChange={(e) => setTtlSeconds(e.target.value)}
            placeholder="e.g. 3600"
          />
        </div>

        <div>
          <label htmlFor="max_views">Max views (optional)</label>
          <br />
          <input
            id="max_views"
            name="max_views"
            type="number"
            min={1}
            step={1}
            value={maxViews}
            onChange={(e) => setMaxViews(e.target.value)}
            placeholder="e.g. 5"
          />
        </div>

        <div>
          <button type="submit" id="submit-btn" disabled={submitting}>
            {submitting ? "Creating..." : "Create Paste"}
          </button>
        </div>
      </form>

      {error !== null && (
        <p id="form-error" role="alert">
          Error: {error}
        </p>
      )}

      {result !== null && (
        <div id="create-result">
          <p>Paste created successfully.</p>
          <p>
            URL:{" "}
            <a href={result.url} id="paste-url">
              {result.url}
            </a>
          </p>
        </div>
      )}
    </main>
  );
}
