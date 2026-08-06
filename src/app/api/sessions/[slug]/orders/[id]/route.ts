import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getEditToken, jsonError } from "@/lib/apiHelpers";
import type { OrderInput } from "@/lib/types";

type Params = { params: Promise<{ slug: string; id: string }> };

function validateOrderInput(body: unknown): body is OrderInput {
  if (typeof body !== "object" || body === null) return false;
  const b = body as Partial<OrderInput>;
  if (!Array.isArray(b.items) || b.items.length === 0) return false;
  for (const item of b.items) {
    if (typeof item.menuItemId !== "string" || !item.menuItemId) return false;
    if (typeof item.quantity !== "number" || item.quantity < 1 || !Number.isInteger(item.quantity)) {
      return false;
    }
    if (!Array.isArray(item.optionIds) || item.optionIds.some((id) => typeof id !== "string")) {
      return false;
    }
  }
  return true;
}

async function requireOwnedOrder(request: Request, slug: string, id: string) {
  const session = await prisma.session.findUnique({ where: { slug } });
  if (!session) return { error: jsonError("Session not found", 404) } as const;

  const order = await prisma.order.findFirst({ where: { id, sessionId: session.id } });
  if (!order) return { error: jsonError("Order not found", 404) } as const;

  if (getEditToken(request) !== order.editToken) {
    return { error: jsonError("Invalid edit token", 403) } as const;
  }
  if (session.status !== "OPEN") {
    return { error: jsonError("This session is closed", 409) } as const;
  }

  return { session, order } as const;
}

// Full replace of an order's line items, re-derived against the current menu.
export async function PATCH(request: Request, { params }: Params) {
  const { slug, id } = await params;
  const auth = await requireOwnedOrder(request, slug, id);
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  if (!validateOrderInput(body)) return jsonError("Invalid order payload", 400);

  const menuItemIds = [...new Set(body.items.map((i) => i.menuItemId))];
  const menuItems = await prisma.menuItem.findMany({
    where: { id: { in: menuItemIds }, sessionId: auth.session.id },
    include: { customizationGroups: { include: { options: true } } },
  });
  const menuItemsById = new Map(menuItems.map((m) => [m.id, m]));
  if (menuItemsById.size !== menuItemIds.length) {
    return jsonError("One or more items are not on this session's menu", 400);
  }

  const orderItemsData = body.items.map((item) => {
    const menuItem = menuItemsById.get(item.menuItemId)!;
    const allOptions = menuItem.customizationGroups.flatMap((g) => g.options);
    const chosenOptions = allOptions.filter((o) => item.optionIds.includes(o.id));
    return {
      menuItemId: menuItem.id,
      quantity: item.quantity,
      unitPriceCentsSnapshot: menuItem.basePriceCents,
      nameSnapshot: menuItem.name,
      note: item.note?.trim() || null,
      options: {
        create: chosenOptions.map((o) => ({
          optionId: o.id,
          labelSnapshot: o.label,
          priceDeltaCentsSnapshot: o.priceDeltaCents,
        })),
      },
    };
  });

  await prisma.$transaction(async (tx) => {
    await tx.orderItem.deleteMany({ where: { orderId: id } });
    await tx.order.update({
      where: { id },
      data: {
        note: body.note?.trim() || null,
        items: { create: orderItemsData },
      },
    });
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request, { params }: Params) {
  const { slug, id } = await params;
  const auth = await requireOwnedOrder(request, slug, id);
  if ("error" in auth) return auth.error;

  await prisma.order.update({ where: { id }, data: { status: "CANCELLED" } });
  return NextResponse.json({ ok: true });
}
