import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminToken, jsonError } from "@/lib/apiHelpers";
import type { MenuItemInput } from "@/lib/types";

type Params = { params: Promise<{ slug: string }> };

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

export async function POST(request: Request, { params }: Params) {
  const { slug } = await params;
  const session = await prisma.session.findUnique({ where: { slug } });
  if (!session) return jsonError("Session not found", 404);
  if (getAdminToken(request) !== session.adminToken) {
    return jsonError("Invalid admin token", 403);
  }

  const body = await request.json().catch(() => null);
  if (!validateMenuItemInput(body)) return jsonError("Invalid menu item payload", 400);

  const lastItem = await prisma.menuItem.findFirst({
    where: { sessionId: session.id },
    orderBy: { sortOrder: "desc" },
  });
  const sortOrder = (lastItem?.sortOrder ?? -1) + 1;

  const menuItem = await prisma.menuItem.create({
    data: {
      sessionId: session.id,
      name: body.name.trim(),
      description: body.description?.trim() || null,
      basePriceCents: Math.round(body.basePriceCents),
      isAvailable: body.isAvailable ?? true,
      sortOrder,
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

  return NextResponse.json(menuItem, { status: 201 });
}
