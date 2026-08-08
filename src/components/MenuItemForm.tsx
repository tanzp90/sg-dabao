"use client";

import { useState } from "react";
import { CUSTOMIZATION_TEMPLATES } from "@/lib/customizationTemplates";
import { parseDollarsToCents } from "@/lib/money";
import type { CustomizationGroupInput, MenuItemDTO, MenuItemInput } from "@/lib/types";

let uid = 0;
function nextId() {
  uid += 1;
  return `draft-${uid}`;
}

type DraftOption = { key: string; label: string; priceDollars: string };
type DraftGroup = {
  key: string;
  name: string;
  type: "SINGLE" | "MULTI";
  required: boolean;
  options: DraftOption[];
};

function toDraftGroups(groups: MenuItemDTO["customizationGroups"]): DraftGroup[] {
  return groups.map((g) => ({
    key: nextId(),
    name: g.name,
    type: g.type,
    required: g.required,
    options: g.options.map((o) => ({
      key: nextId(),
      label: o.label,
      priceDollars: (o.priceDeltaCents / 100).toFixed(2),
    })),
  }));
}

export function MenuItemForm({
  initial,
  onCancel,
  onSubmit,
  submitting,
}: {
  initial?: MenuItemDTO;
  onCancel: () => void;
  onSubmit: (input: MenuItemInput) => Promise<void>;
  submitting: boolean;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [priceDollars, setPriceDollars] = useState(
    initial ? (initial.basePriceCents / 100).toFixed(2) : ""
  );
  const [groups, setGroups] = useState<DraftGroup[]>(
    initial ? toDraftGroups(initial.customizationGroups) : []
  );
  const [error, setError] = useState<string | null>(null);

  function addTemplate(template: (typeof CUSTOMIZATION_TEMPLATES)[number]) {
    setGroups((gs) => [
      ...gs,
      {
        key: nextId(),
        name: template.name,
        type: template.type,
        required: template.required,
        options: template.options.map((o) => ({
          key: nextId(),
          label: o.label,
          priceDollars: (o.priceDeltaCents / 100).toFixed(2),
        })),
      },
    ]);
  }

  function addBlankGroup() {
    setGroups((gs) => [
      ...gs,
      { key: nextId(), name: "", type: "MULTI", required: false, options: [] },
    ]);
  }

  function updateGroup(key: string, patch: Partial<DraftGroup>) {
    setGroups((gs) => gs.map((g) => (g.key === key ? { ...g, ...patch } : g)));
  }

  function removeGroup(key: string) {
    setGroups((gs) => gs.filter((g) => g.key !== key));
  }

  function addOption(groupKey: string) {
    setGroups((gs) =>
      gs.map((g) =>
        g.key === groupKey
          ? { ...g, options: [...g.options, { key: nextId(), label: "", priceDollars: "0" }] }
          : g
      )
    );
  }

  function updateOption(groupKey: string, optionKey: string, patch: Partial<DraftOption>) {
    setGroups((gs) =>
      gs.map((g) =>
        g.key === groupKey
          ? {
              ...g,
              options: g.options.map((o) => (o.key === optionKey ? { ...o, ...patch } : o)),
            }
          : g
      )
    );
  }

  function removeOption(groupKey: string, optionKey: string) {
    setGroups((gs) =>
      gs.map((g) =>
        g.key === groupKey ? { ...g, options: g.options.filter((o) => o.key !== optionKey) } : g
      )
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Item name is required");
      return;
    }
    for (const g of groups) {
      if (!g.name.trim()) {
        setError("Every customization group needs a name");
        return;
      }
      if (g.options.length === 0) {
        setError(`"${g.name}" needs at least one option`);
        return;
      }
      for (const o of g.options) {
        if (!o.label.trim()) {
          setError(`"${g.name}" has an option with no label`);
          return;
        }
      }
    }

    const customizationGroups: CustomizationGroupInput[] = groups.map((g) => ({
      name: g.name.trim(),
      type: g.type,
      required: g.required,
      options: g.options.map((o) => ({
        label: o.label.trim(),
        priceDeltaCents: parseDollarsToCents(o.priceDollars),
      })),
    }));

    await onSubmit({
      name: name.trim(),
      description: description.trim() || undefined,
      basePriceCents: parseDollarsToCents(priceDollars),
      customizationGroups,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-neutral-200 bg-neutral-50 p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[2fr_1fr]">
        <div>
          <label className="block text-xs font-medium text-neutral-600">Item name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Chicken Rice"
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-600">Base price ($)</label>
          <input
            value={priceDollars}
            onChange={(e) => setPriceDollars(e.target.value)}
            inputMode="decimal"
            placeholder="4.00"
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-neutral-600">
          Description <span className="text-neutral-400">(optional)</span>
        </label>
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g. Steamed chicken with fragrant rice"
          className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-neutral-600">Customizations</span>
        </div>

        {groups.map((group) => (
          <div key={group.key} className="space-y-2 rounded-lg border border-neutral-200 bg-white p-3">
            <div className="flex items-center gap-2">
              <input
                value={group.name}
                onChange={(e) => updateGroup(group.key, { name: e.target.value })}
                placeholder="Group name, e.g. Add-ons"
                className="min-w-0 flex-1 rounded-md border border-neutral-300 px-2 py-1 text-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
              <select
                value={group.type}
                onChange={(e) => updateGroup(group.key, { type: e.target.value as "SINGLE" | "MULTI" })}
                className="shrink-0 rounded-md border border-neutral-300 px-2 py-1 text-xs"
              >
                <option value="MULTI">Pick any</option>
                <option value="SINGLE">Pick one</option>
              </select>
              <label className="flex shrink-0 items-center gap-1 text-xs text-neutral-500">
                <input
                  type="checkbox"
                  checked={group.required}
                  onChange={(e) => updateGroup(group.key, { required: e.target.checked })}
                />
                required
              </label>
              <button
                type="button"
                onClick={() => removeGroup(group.key)}
                className="shrink-0 text-xs text-red-500 hover:underline"
              >
                remove
              </button>
            </div>

            <div className="space-y-1.5 pl-1">
              {group.options.map((option) => (
                <div key={option.key} className="flex items-center gap-2">
                  <input
                    value={option.label}
                    onChange={(e) => updateOption(group.key, option.key, { label: e.target.value })}
                    placeholder="Option label, e.g. Add Egg"
                    className="min-w-0 flex-1 rounded-md border border-neutral-300 px-2 py-1 text-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                  <span className="text-xs text-neutral-400">+$</span>
                  <input
                    value={option.priceDollars}
                    onChange={(e) =>
                      updateOption(group.key, option.key, { priceDollars: e.target.value })
                    }
                    inputMode="decimal"
                    className="w-16 rounded-md border border-neutral-300 px-2 py-1 text-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => removeOption(group.key, option.key)}
                    className="shrink-0 text-xs text-red-500 hover:underline"
                  >
                    ✕
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => addOption(group.key)}
                className="text-xs font-medium text-amber-600 hover:underline"
              >
                + add option
              </button>
            </div>
          </div>
        ))}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={addBlankGroup}
            className="rounded-lg border border-dashed border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-600 hover:bg-neutral-100"
          >
            + custom group
          </button>
          {CUSTOMIZATION_TEMPLATES.map((t) => (
            <button
              key={t.name}
              type="button"
              onClick={() => addTemplate(t)}
              className="rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-600 hover:bg-neutral-100"
            >
              + {t.name}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-2 pt-1">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-600 disabled:opacity-60"
        >
          {submitting ? "Saving…" : initial ? "Save changes" : "Add item"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-600 hover:bg-neutral-100"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
