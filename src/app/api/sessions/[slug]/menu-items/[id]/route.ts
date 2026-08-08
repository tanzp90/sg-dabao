import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminToken, jsonError } from "@/lib/apiHelpers";
import type { MenuItemInput } from "@/lib/types";

type Params = { params: Promise<{ slug: string; id: string }> };

async function requireAdminSession(request: Request, slug: string) {
  const session = await prisma.session.findUnique({ where: { slug } });
  if (!session) return { error: jsonError("Session not found", 404) } as const;
  if (getAdminToken(request) !== session.adminToken) {
    return { error: jsonError("Invalid admin token", 403) } as const;
  }
  return { session } as const;
}

function validateMenuItemInput(body: unknown): body is MenuItemInput {
  if (typeof body !== "object" || body === null) return false;
  const b = body as Partial<MenuItemInput>;
  if (typeof b.name !== "string" || !b.name.trim()) return false;
  if (typeof b.basePriceCents !== "number" || !Number.isFinite(b.basePriceCents)) return false;
  if (!Array.isArray(b.customizationGroups)) return false;
  for (const group of b.customizationGroups) {
    if (typeof group.name !== "string" || !group.name.trim()) return false;
    if (group.type !== "SINGLE" && group.type !== "MULTI") return false;
    if (!Array.isArray(group.options)) return false;
    for (const option of group.options) {
      if (typeof option.label !== "string" || !option.label.trim()) return false;
      if (typeof option.priceDeltaCents !== "number" || !Number.isFinite(option.priceDeltaCents)) {
        return false;
      }
    }
  }
  return true;
}

// Full replace of a menu item's fields and customization groups/options.
// Existing groups/options are dropped and recreated — order history keeps its
// own snapshot, so this doesn't retroactively change past orders.
export async function PATCH(request: Request, { params }: Params) {
  const { slug, id } = await params;
  const auth = await requireAdminSession(request, slug);
  if ("error" in auth) return auth.error;

  const menuItem = await prisma.menuItem.findFirst({
    where: { id, sessionId: auth.session.id },
  });
  if (!menuItem) return jsonError("Menu item not found", 404);

  const body = await request.json().catch(() => null);
  if (!validateMenuItemInput(body)) return jsonError("Invalid menu item payload", 400);

  const updated = await prisma.$transaction(async (tx) => {
    await tx.customizationGroup.deleteMany({ where: { menuItemId: id } });
    return tx.menuItem.update({
      where: { id },
      data: {
        name: body.name.trim(),
        description: body.description?.trim() || null,
        basePriceCents: Math.round(body.basePriceCents),
        isAvailable: body.isAvailable ?? true,
        customizationGroups: {
          create: body.customizationGroups.map((group, groupIndex) => ({
            name: group.name.trim(),
            type: group.type,
            required: group.required ?? false,
            sortOrder: groupIndex,
            options: {
              create: group.options.map((option, optionIndex) => ({
                label: option.label.trim(),
                priceDeltaCents: Math.round(option.priceDeltaCents),
                sortOrder: optionIndex,
              })),
            },
          })),
        },
      },
      include: { customizationGroups: { include: { options: true } } },
    });
  });

  return NextResponse.json(updated);
}

export async function DELETE(request: Request, { params }: Params) {
  const { slug, id } = await params;
  const auth = await requireAdminSession(request, slug);
  if ("error" in auth) return auth.error;

  const menuItem = await prisma.menuItem.findFirst({
    where: { id, sessionId: auth.session.id },
    include: { _count: { select: { orderItems: true } } },
  });
  if (!menuItem) return jsonError("Menu item not found", 404);

  if (menuItem._count.orderItems > 0) {
    return jsonError(
      "This item has orders already submitted against it — mark it unavailable instead of deleting.",
      409
    );
  }

  await prisma.menuItem.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
