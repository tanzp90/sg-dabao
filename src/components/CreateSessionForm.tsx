"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest, ApiError } from "@/lib/fetcher";
import { setStoredAdminToken } from "@/lib/clientStorage";

export function CreateSessionForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [stallName, setStallName] = useState("");
  const [organizerName, setOrganizerName] = useState("");
  const [paymentInfo, setPaymentInfo] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const { slug, adminToken } = await apiRequest<{ slug: string; adminToken: string }>(
        "/api/sessions",
        "POST",
        {
          title: title.trim() || `${stallName.trim()} run`,
          stallName: stallName.trim(),
          organizerName: organizerName.trim(),
          paymentInfo: paymentInfo.trim() || undefined,
        }
      );
      setStoredAdminToken(slug, adminToken);
      router.push(`/s/${slug}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong, please try again.");
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-md space-y-4 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm"
    >
      <div>
        <label htmlFor="stallName" className="block text-sm font-medium text-neutral-700">
          Stall / store name
        </label>
        <input
          id="stallName"
          required
          value={stallName}
          onChange={(e) => setStallName(e.target.value)}
          placeholder="e.g. Ah Huat Chicken Rice"
          className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
        />
      </div>

      <div>
        <label htmlFor="title" className="block text-sm font-medium text-neutral-700">
          Session name <span className="text-neutral-400">(optional)</span>
        </label>
        <input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Friday lunch run"
          className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
        />
      </div>

      <div>
        <label htmlFor="organizerName" className="block text-sm font-medium text-neutral-700">
          Your name
        </label>
        <input
          id="organizerName"
          required
          value={organizerName}
          onChange={(e) => setOrganizerName(e.target.value)}
          placeholder="Who's collecting orders"
          className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
        />
      </div>

      <div>
        <label htmlFor="paymentInfo" className="block text-sm font-medium text-neutral-700">
          Payment info <span className="text-neutral-400">(optional)</span>
        </label>
        <input
          id="paymentInfo"
          value={paymentInfo}
          onChange={(e) => setPaymentInfo(e.target.value)}
          placeholder="e.g. PayNow 9123 4567"
          className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
        />
        <p className="mt-1 text-xs text-neutral-500">Shown to everyone so they know how to pay you back.</p>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? "Creating…" : "Start a makan session"}
      </button>
    </form>
  );
}
