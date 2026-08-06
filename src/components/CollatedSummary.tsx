"use client";

import { formatCents } from "@/lib/money";
import type { OrderDTO } from "@/lib/types";

type AggregatedLine = {
  key: string;
  name: string;
  optionsLabel: string;
  quantity: number;
  totalCents: number;
};

function aggregate(orders: OrderDTO[]): AggregatedLine[] {
  const byKey = new Map<string, AggregatedLine>();

  for (const order of orders) {
    if (order.status === "CANCELLED") continue;
    for (const item of order.items) {
      const optionsLabel = item.options
        .map((o) => o.labelSnapshot)
        .sort()
        .join(", ");
      const key = `${item.nameSnapshot}::${optionsLabel}`;
      const existing = byKey.get(key);
      if (existing) {
        existing.quantity += item.quantity;
        existing.totalCents += item.lineTotalCents;
      } else {
        byKey.set(key, {
          key,
          name: item.nameSnapshot,
          optionsLabel,
          quantity: item.quantity,
          totalCents: item.lineTotalCents,
        });
      }
    }
  }

  return [...byKey.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function CollatedSummary({ orders }: { orders: OrderDTO[] }) {
  const lines = aggregate(orders);
  const grandTotalCents = orders
    .filter((o) => o.status !== "CANCELLED")
    .reduce((sum, o) => sum + o.totalCents, 0);
  const participantCount = new Set(
    orders.filter((o) => o.status !== "CANCELLED").map((o) => o.participantName)
  ).size;

  return (
    <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
      <div className="flex items-baseline justify-between">
        <h2 className="font-semibold text-neutral-900">Order for the stall</h2>
        <span className="text-xs text-neutral-400">
          {participantCount} {participantCount === 1 ? "person" : "people"}
        </span>
      </div>

      {lines.length === 0 ? (
        <p className="mt-3 text-sm text-neutral-500">No orders yet — be the first!</p>
      ) : (
        <ul className="mt-3 divide-y divide-neutral-100">
          {lines.map((line) => (
            <li key={line.key} className="flex items-start justify-between gap-3 py-2 text-sm">
              <div>
                <span className="font-medium text-neutral-800">
                  {line.quantity}× {line.name}
                </span>
                {line.optionsLabel && (
                  <p className="text-xs text-neutral-500">{line.optionsLabel}</p>
                )}
              </div>
              <span className="shrink-0 text-neutral-600">{formatCents(line.totalCents)}</span>
            </li>
          ))}
        </ul>
      )}

      {lines.length > 0 && (
        <div className="mt-3 flex justify-between border-t border-neutral-200 pt-3 text-sm font-semibold text-neutral-900">
          <span>Grand total</span>
          <span>{formatCents(grandTotalCents)}</span>
        </div>
      )}
    </section>
  );
}
