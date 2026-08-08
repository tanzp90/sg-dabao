"use client";

import { useState } from "react";
import { apiRequest, ApiError } from "@/lib/fetcher";
import { formatCents } from "@/lib/money";
import {
  getStoredParticipantName,
  setStoredParticipantName,
  storeEditToken,
} from "@/lib/clientStorage";
import type { MenuItemDTO } from "@/lib/types";

type CartLine = {
  key: string;
  menuItemId: string;
  name: string;
  unitPriceCents: number;
  quantity: number;
  selectedOptionIds: string[];
  optionsLabel: string;
  optionsCents: number;
  note: string;
};

let cartKeySeq = 0;

function ItemPicker({ item, onAdd }: { item: MenuItemDTO; onAdd: (line: CartLine) => void }) {
  const [open, setOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [note, setNote] = useState("");
  const [warning, setWarning] = useState<string | null>(null);

  function toggleOption(groupId: string, optionId: string, type: "SINGLE" | "MULTI") {
    setSelected((prev) => {
      const current = prev[groupId] ?? [];
      if (type === "SINGLE") {
        return { ...prev, [groupId]: current[0] === optionId ? [] : [optionId] };
      }
      const next = current.includes(optionId)
        ? current.filter((id) => id !== optionId)
        : [...current, optionId];
      return { ...prev, [groupId]: next };
    });
  }

  function handleAdd() {
    for (const group of item.customizationGroups) {
      const chosen = selected[group.id] ?? [];
      if (group.required && chosen.length === 0) {
        setWarning(`Please choose an option for "${group.name}"`);
        return;
      }
    }
    setWarning(null);

    const allOptionIds = Object.values(selected).flat();
    const chosenOptions = item.customizationGroups
      .flatMap((g) => g.options)
      .filter((o) => allOptionIds.includes(o.id));

    onAdd({
      key: `cart-${(cartKeySeq += 1)}`,
      menuItemId: item.id,
      name: item.name,
      unitPriceCents: item.basePriceCents,
      quantity,
      selectedOptionIds: allOptionIds,
      optionsLabel: chosenOptions.map((o) => o.label).join(", "),
      optionsCents: chosenOptions.reduce((sum, o) => sum + o.priceDeltaCents, 0),
      note: note.trim(),
    });

    setOpen(false);
    setQuantity(1);
    setSelected({});
    setNote("");
  }

  return (
    <div className="rounded-xl border border-neutral-200">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 p-3 text-left"
      >
        <div>
          <p className="font-medium text-neutral-800">{item.name}</p>
          {item.description && <p className="text-xs text-neutral-500">{item.description}</p>}
        </div>
        <span className="shrink-0 text-sm font-medium text-neutral-600">
          {formatCents(item.basePriceCents)}
        </span>
      </button>

      {open && (
        <div className="space-y-3 border-t border-neutral-100 p-3">
          {item.customizationGroups.map((group) => (
            <div key={group.id}>
              <p className="text-xs font-medium text-neutral-600">
                {group.name}
                {group.required && <span className="text-amber-600"> · required</span>}
              </p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {group.options.map((option) => {
                  const isSelected = (selected[group.id] ?? []).includes(option.id);
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => toggleOption(group.id, option.id, group.type)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                        isSelected
                          ? "border-amber-500 bg-amber-500 text-white"
                          : "border-neutral-300 text-neutral-600 hover:bg-neutral-50"
                      }`}
                    >
                      {option.label}
                      {option.priceDeltaCents !== 0 && ` (+${formatCents(option.priceDeltaCents)})`}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <div>
            <label className="block text-xs font-medium text-neutral-600">
              Note <span className="text-neutral-400">(optional)</span>
            </label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. less salty"
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-1.5 text-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>

          {warning && <p className="text-xs text-red-600">{warning}</p>}

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="h-7 w-7 rounded-full border border-neutral-300 text-sm text-neutral-600 hover:bg-neutral-50"
              >
                −
              </button>
              <span className="w-4 text-center text-sm">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="h-7 w-7 rounded-full border border-neutral-300 text-sm text-neutral-600 hover:bg-neutral-50"
              >
                +
              </button>
            </div>
            <button
              type="button"
              onClick={handleAdd}
              className="rounded-lg bg-amber-500 px-4 py-1.5 text-sm font-semibold text-white hover:bg-amber-600"
            >
              Add to order
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function OrderBuilder({
  slug,
  menuItems,
  onSubmitted,
}: {
  slug: string;
  menuItems: MenuItemDTO[];
  onSubmitted: () => void;
}) {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [name, setName] = useState(() => getStoredParticipantName() ?? "");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const available = menuItems.filter((item) => item.isAvailable);
  const cartTotalCents = cart.reduce(
    (sum, line) => sum + (line.unitPriceCents + line.optionsCents) * line.quantity,
    0
  );

  function removeLine(key: string) {
    setCart((c) => c.filter((line) => line.key !== key));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (cart.length === 0) {
      setError("Add at least one item first");
      return;
    }
    if (!name.trim()) {
      setError("Enter your name so people know whose order this is");
      return;
    }

    setSubmitting(true);
    try {
      const { orderId, editToken } = await apiRequest<{ orderId: string; editToken: string }>(
        `/api/sessions/${slug}/orders`,
        "POST",
        {
          participantName: name.trim(),
          note: note.trim() || undefined,
          items: cart.map((line) => ({
            menuItemId: line.menuItemId,
            quantity: line.quantity,
            note: line.note || undefined,
            optionIds: line.selectedOptionIds,
          })),
        }
      );
      storeEditToken(slug, orderId, editToken);
      setStoredParticipantName(name.trim());
      setCart([]);
      setNote("");
      onSubmitted();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not submit order");
    } finally {
      setSubmitting(false);
    }
  }

  if (available.length === 0) {
    return (
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 text-center text-sm text-neutral-500 shadow-sm">
        No menu items yet — waiting for the organizer to add the menu.
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
      <h2 className="font-semibold text-neutral-900">Add your order</h2>
      <div className="mt-3 space-y-2">
        {available.map((item) => (
          <ItemPicker key={item.id} item={item} onAdd={(line) => setCart((c) => [...c, line])} />
        ))}
      </div>

      {cart.length > 0 && (
        <div className="mt-4 space-y-2 rounded-xl bg-amber-50 p-3">
          <p className="text-xs font-medium text-amber-800">Your cart</p>
          {cart.map((line) => (
            <div key={line.key} className="flex items-start justify-between gap-2 text-sm">
              <div>
                <p className="text-neutral-800">
                  {line.quantity}× {line.name}
                </p>
                {line.optionsLabel && (
                  <p className="text-xs text-neutral-500">{line.optionsLabel}</p>
                )}
                {line.note && <p className="text-xs text-neutral-400">note: {line.note}</p>}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="text-neutral-600">
                  {formatCents((line.unitPriceCents + line.optionsCents) * line.quantity)}
                </span>
                <button
                  onClick={() => removeLine(line.key)}
                  className="text-xs text-red-500 hover:underline"
                >
                  remove
                </button>
              </div>
            </div>
          ))}
          <div className="flex justify-between border-t border-amber-200 pt-2 text-sm font-semibold text-amber-900">
            <span>Total</span>
            <span>{formatCents(cartTotalCents)}</span>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        <div>
          <label className="block text-xs font-medium text-neutral-600">Your name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Bob"
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-600">
            Order note <span className="text-neutral-400">(optional)</span>
          </label>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. deliver to level 12"
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-600 disabled:opacity-60"
        >
          {submitting ? "Submitting…" : "Submit my order"}
        </button>
      </form>
    </section>
  );
}
