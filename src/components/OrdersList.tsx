"use client";

import { useState } from "react";
import { apiRequest, ApiError } from "@/lib/fetcher";
import { formatCents } from "@/lib/money";
import { getEditTokens } from "@/lib/clientStorage";
import type { OrderDTO } from "@/lib/types";

export function OrdersList({
  slug,
  orders,
  sessionOpen,
  onChanged,
}: {
  slug: string;
  orders: OrderDTO[];
  sessionOpen: boolean;
  onChanged: () => void;
}) {
  const editTokens = typeof window !== "undefined" ? getEditTokens(slug) : {};
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function cancelOrder(order: OrderDTO) {
    const token = editTokens[order.id];
    if (!token) return;
    if (!confirm(`Cancel ${order.participantName}'s order?`)) return;

    setCancellingId(order.id);
    setError(null);
    try {
      await apiRequest(`/api/sessions/${slug}/orders/${order.id}`, "DELETE", undefined, {
        "x-edit-token": token,
      });
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not cancel order");
    } finally {
      setCancellingId(null);
    }
  }

  const visibleOrders = orders.filter((o) => o.status !== "CANCELLED");

  return (
    <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
      <h2 className="font-semibold text-neutral-900">Who&apos;s ordered</h2>

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      {visibleOrders.length === 0 ? (
        <p className="mt-3 text-sm text-neutral-500">No one has ordered yet.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {visibleOrders.map((order) => {
            const isMine = Boolean(editTokens[order.id]);
            return (
              <li key={order.id} className="rounded-xl border border-neutral-200 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-neutral-800">
                      {order.participantName}
                      {isMine && (
                        <span className="ml-1.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                          you
                        </span>
                      )}
                    </p>
                    {order.note && <p className="text-xs text-neutral-500">note: {order.note}</p>}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-sm font-medium text-neutral-600">
                      {formatCents(order.totalCents)}
                    </span>
                    {isMine && sessionOpen && (
                      <button
                        onClick={() => cancelOrder(order)}
                        disabled={cancellingId === order.id}
                        className="text-xs text-red-500 hover:underline disabled:opacity-50"
                      >
                        cancel
                      </button>
                    )}
                  </div>
                </div>
                <ul className="mt-2 space-y-0.5">
                  {order.items.map((item) => (
                    <li key={item.id} className="text-xs text-neutral-600">
                      {item.quantity}× {item.nameSnapshot}
                      {item.options.length > 0 && (
                        <span className="text-neutral-400">
                          {" "}
                          ({item.options.map((o) => o.labelSnapshot).join(", ")})
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
