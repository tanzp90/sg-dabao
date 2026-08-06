"use client";

import useSWR from "swr";
import { fetcher, ApiError, apiRequest } from "@/lib/fetcher";
import { getStoredAdminToken } from "@/lib/clientStorage";
import type { SessionDetailResponse } from "@/lib/types";
import { ShareLink } from "@/components/ShareLink";
import { MenuEditor } from "@/components/MenuEditor";
import { OrderBuilder } from "@/components/OrderBuilder";
import { CollatedSummary } from "@/components/CollatedSummary";
import { OrdersList } from "@/components/OrdersList";

export function SessionView({ slug }: { slug: string }) {
  const adminToken = typeof window !== "undefined" ? getStoredAdminToken(slug) : null;

  const { data, error, isLoading, mutate } = useSWR<SessionDetailResponse>(
    [`/api/sessions/${slug}`, adminToken],
    ([url, token]: [string, string | null]) =>
      fetcher<SessionDetailResponse>(url, token ? { "x-admin-token": token } : undefined),
    { refreshInterval: 4000, revalidateOnFocus: true }
  );

  if (isLoading) {
    return <div className="flex flex-1 items-center justify-center text-neutral-400">Loading…</div>;
  }

  if (error) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 text-center">
        <p className="text-lg font-medium text-neutral-800">
          {notFound ? "Session not found" : "Something went wrong"}
        </p>
        <p className="text-sm text-neutral-500">
          {notFound
            ? `No session with code "${slug}". Check the link and try again.`
            : (error as Error).message}
        </p>
      </div>
    );
  }

  if (!data) return null;

  const { session, menuItems, orders } = data;

  async function toggleSessionStatus() {
    if (!adminToken) return;
    const nextStatus = session.status === "OPEN" ? "CLOSED" : "OPEN";
    await apiRequest(`/api/sessions/${slug}/close`, "PATCH", { status: nextStatus }, {
      "x-admin-token": adminToken,
    });
    mutate();
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-8">
      <header className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-neutral-900">{session.title}</h1>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                  session.status === "OPEN"
                    ? "bg-green-100 text-green-700"
                    : "bg-neutral-200 text-neutral-600"
                }`}
              >
                {session.status === "OPEN" ? "Open" : "Closed"}
              </span>
            </div>
            <p className="mt-1 text-sm text-neutral-600">
              {session.stallName} · organised by {session.organizerName}
            </p>
            {session.paymentInfo && (
              <p className="mt-1 text-sm text-neutral-500">
                Pay: <span className="font-medium text-neutral-700">{session.paymentInfo}</span>
              </p>
            )}
          </div>
          {session.isAdmin && (
            <button
              onClick={toggleSessionStatus}
              className="shrink-0 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 transition hover:bg-neutral-100"
            >
              {session.status === "OPEN" ? "Close session" : "Reopen"}
            </button>
          )}
        </div>
        <div className="mt-4">
          <ShareLink slug={slug} />
        </div>
      </header>

      {session.isAdmin && (
        <MenuEditor slug={slug} adminToken={adminToken!} menuItems={menuItems} onChanged={mutate} />
      )}

      {session.status === "OPEN" ? (
        <OrderBuilder slug={slug} menuItems={menuItems} onSubmitted={mutate} />
      ) : (
        !session.isAdmin && (
          <p className="rounded-2xl border border-neutral-200 bg-white p-5 text-center text-sm text-neutral-500 shadow-sm">
            This session is closed — no more orders can be added.
          </p>
        )
      )}

      <CollatedSummary orders={orders} />

      <OrdersList slug={slug} orders={orders} sessionOpen={session.status === "OPEN"} onChanged={mutate} />
    </div>
  );
}
