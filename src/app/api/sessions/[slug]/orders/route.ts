import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createToken } from "@/lib/ids";
import { jsonError } from "@/lib/apiHelpers";
import type { OrderInput } from "@/lib/types";

type Params = { params: Promise<{ slug: string }> };

function validateOrderInput(body: unknown): body is OrderInput {
  if (typeof body !== "object" || body === null) return false;
  const b = body as Partial<OrderInput>;
  if (typeof b.participantName !== "string" || !b.participantName.trim()) return false;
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

export async function POST(request: Request, { params }: Params) {
  const { slug } = await params;
  const session = await prisma.session.findUnique({ where: { slug } });
  if (!session) return jsonError("Session not found", 404);
  if (session.status !== "OPEN") return jsonError("This session is closed to new orders", 409);

  const body = await request.json().catch(() => null);
  if (!validateOrderInput(body)) return jsonError("Invalid order payload", 400);

  const menuItemIds = [...new Set(body.items.map((i) => i.menuItemId))];
  const menuItems = await prisma.menuItem.findMany({
    where: { id: { in: menuItemIds }, sessionId: session.id },
    include: { customizationGroups: { include: { options: true } } },
  });
  const menuItemsById = new Map(menuItems.map((m) => [m.id, m]));

  if (menuItemsById.size !== menuItemIds.length) {
    return jsonError("One or more items are not on this session's menu", 400);
  }
  for (const menuItem of menuItems) {
    if (!menuItem.isAvailable) {
      return jsonError(`"${menuItem.name}" is no longer available`, 409);
    }
  }

  // Re-derive prices from the current menu — never trust client-submitted prices.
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

  const participantName = body.participantName.trim();
  const editToken = createToken();

  const order = await prisma.$transaction(async (tx) => {
    const participant = await tx.participant.upsert({
      where: { sessionId_name: { sessionId: session.id, name: participantName } },
      update: {},
      create: { sessionId: session.id, name: participantName },
    });

    return tx.order.create({
      data: {
        sessionId: session.id,
        participantId: participant.id,
        editToken,
        note: body.note?.trim() || null,
        items: { create: orderItemsData },
      },
    });
  });

  return NextResponse.json({ orderId: order.id, editToken }, { status: 201 });
}
