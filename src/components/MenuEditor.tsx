"use client";

import { useState } from "react";
import { apiRequest, ApiError } from "@/lib/fetcher";
import { formatCents } from "@/lib/money";
import type { MenuItemDTO, MenuItemInput } from "@/lib/types";
import { MenuItemForm } from "@/components/MenuItemForm";

export function MenuEditor({
  slug,
  adminToken,
  menuItems,
  onChanged,
}: {
  slug: string;
  adminToken: string;
  menuItems: MenuItemDTO[];
  onChanged: () => void;
}) {
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(menuItems.length === 0);

  async function createItem(input: MenuItemInput) {
    setSubmitting(true);
    setError(null);
    try {
      await apiRequest(`/api/sessions/${slug}/menu-items`, "POST", input, {
        "x-admin-token": adminToken,
      });
      setAdding(false);
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not add item");
    } finally {
      setSubmitting(false);
    }
  }

  async function updateItem(id: string, input: MenuItemInput) {
    setSubmitting(true);
    setError(null);
    try {
      await apiRequest(`/api/sessions/${slug}/menu-items/${id}`, "PATCH", input, {
        "x-admin-token": adminToken,
      });
      setEditingId(null);
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save item");
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteItem(id: string) {
    if (!confirm("Remove this item from the menu?")) return;
    setError(null);
    try {
      await apiRequest(`/api/sessions/${slug}/menu-items/${id}`, "DELETE", undefined, {
        "x-admin-token": adminToken,
      });
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not remove item");
    }
  }

  async function toggleAvailability(item: MenuItemDTO) {
    setError(null);
    try {
      await apiRequest(
        `/api/sessions/${slug}/menu-items/${item.id}`,
        "PATCH",
        {
          name: item.name,
          description: item.description ?? undefined,
          basePriceCents: item.basePriceCents,
          isAvailable: !item.isAvailable,
          customizationGroups: item.customizationGroups.map((g) => ({
            name: g.name,
            type: g.type,
            required: g.required,
            options: g.options.map((o) => ({ label: o.label, priceDeltaCents: o.priceDeltaCents })),
          })),
        },
        { "x-admin-token": adminToken }
      );
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update item");
    }
  }

  return (
    <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between text-left"
      >
        <h2 className="font-semibold text-neutral-900">Manage menu</h2>
        <span className="text-xs text-neutral-400">{open ? "hide" : "show"}</span>
      </button>

      {open && (
        <div className="mt-4 space-y-3">
          {error && <p className="text-sm text-red-600">{error}</p>}

          {menuItems.map((item) =>
            editingId === item.id ? (
              <MenuItemForm
                key={item.id}
                initial={item}
                submitting={submitting}
                onCancel={() => setEditingId(null)}
                onSubmit={(input) => updateItem(item.id, input)}
              />
            ) : (
              <div
                key={item.id}
                className={`flex items-start justify-between gap-3 rounded-xl border border-neutral-200 p-3 ${
                  item.isAvailable ? "" : "opacity-50"
                }`}
              >
                <div>
                  <p className="font-medium text-neutral-800">
                    {item.name}{" "}
                    <span className="font-normal text-neutral-500">
                      {formatCents(item.basePriceCents)}
                    </span>
                  </p>
                  {item.description && (
                    <p className="text-xs text-neutral-500">{item.description}</p>
                  )}
                  {item.customizationGroups.length > 0 && (
                    <p className="mt-1 text-xs text-neutral-400">
                      {item.customizationGroups.map((g) => g.name).join(" · ")}
                    </p>
                  )}
                  {!item.isAvailable && (
                    <p className="mt-1 text-xs font-medium text-neutral-500">Unavailable</p>
                  )}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1 text-xs">
                  <button
                    onClick={() => setEditingId(item.id)}
                    className="font-medium text-amber-600 hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => toggleAvailability(item)}
                    className="text-neutral-500 hover:underline"
                  >
                    {item.isAvailable ? "Mark unavailable" : "Mark available"}
                  </button>
                  <button
                    onClick={() => deleteItem(item.id)}
                    className="text-red-500 hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </div>
            )
          )}

          {adding ? (
            <MenuItemForm
              submitting={submitting}
              onCancel={() => setAdding(false)}
              onSubmit={createItem}
            />
          ) : (
            <button
              onClick={() => setAdding(true)}
              className="w-full rounded-xl border border-dashed border-neutral-300 py-2.5 text-sm font-medium text-neutral-600 hover:bg-neutral-50"
            >
              + Add menu item
            </button>
          )}
        </div>
      )}
    </section>
  );
}
