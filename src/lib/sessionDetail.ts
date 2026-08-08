import { prisma } from "@/lib/db";
import type {
  SessionDetailResponse,
  MenuItemDTO,
  OrderDTO,
  OrderItemDTO,
} from "@/lib/types";

/** Loads a session by slug plus its full menu and order list, shaped for the client. */
export async function buildSessionDetail(
  slug: string,
  isAdmin: boolean
): Promise<SessionDetailResponse | null> {
  const session = await prisma.session.findUnique({
    where: { slug },
    include: {
      menuItems: {
        orderBy: { sortOrder: "asc" },
        include: {
          customizationGroups: {
            orderBy: { sortOrder: "asc" },
            include: { options: { orderBy: { sortOrder: "asc" } } },
          },
        },
      },
      orders: {
        where: { status: { not: "CANCELLED" } },
        orderBy: { createdAt: "asc" },
        include: {
          participant: true,
          items: { include: { options: true } },
        },
      },
    },
  });

  if (!session) return null;

  const menuItems: MenuItemDTO[] = session.menuItems.map((item) => ({
    id: item.id,
    name: item.name,
    description: item.description,
    basePriceCents: item.basePriceCents,
    isAvailable: item.isAvailable,
    sortOrder: item.sortOrder,
    customizationGroups: item.customizationGroups.map((group) => ({
      id: group.id,
      name: group.name,
      type: group.type as "SINGLE" | "MULTI",
      required: group.required,
      sortOrder: group.sortOrder,
      options: group.options.map((option) => ({
        id: option.id,
        label: option.label,
        priceDeltaCents: option.priceDeltaCents,
        sortOrder: option.sortOrder,
      })),
    })),
  }));

  const orders: OrderDTO[] = session.orders.map((order) => {
    const items: OrderItemDTO[] = order.items.map((item) => {
      const optionsTotal = item.options.reduce(
        (sum, opt) => sum + opt.priceDeltaCentsSnapshot,
        0
      );
      return {
        id: item.id,
        menuItemId: item.menuItemId,
        nameSnapshot: item.nameSnapshot,
        quantity: item.quantity,
        unitPriceCentsSnapshot: item.unitPriceCentsSnapshot,
        note: item.note,
        options: item.options.map((opt) => ({
          id: opt.id,
          labelSnapshot: opt.labelSnapshot,
          priceDeltaCentsSnapshot: opt.priceDeltaCentsSnapshot,
        })),
        lineTotalCents:
          (item.unitPriceCentsSnapshot + optionsTotal) * item.quantity,
      };
    });
    return {
      id: order.id,
      participantName: order.participant.name,
      note: order.note,
      status: order.status as "SUBMITTED" | "PAID" | "CANCELLED",
      createdAt: order.createdAt.toISOString(),
      items,
      totalCents: items.reduce((sum, i) => sum + i.lineTotalCents, 0),
    };
  });

  return {
    session: {
      id: session.id,
      slug: session.slug,
      title: session.title,
      stallName: session.stallName,
      organizerName: session.organizerName,
      paymentInfo: session.paymentInfo,
      status: session.status as "OPEN" | "CLOSED",
      closesAt: session.closesAt ? session.closesAt.toISOString() : null,
      createdAt: session.createdAt.toISOString(),
      isAdmin,
    },
    menuItems,
    orders,
  };
}
