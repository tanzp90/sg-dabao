export type CustomizationOptionDTO = {
  id: string;
  label: string;
  priceDeltaCents: number;
  sortOrder: number;
};

export type CustomizationGroupDTO = {
  id: string;
  name: string;
  type: "SINGLE" | "MULTI";
  required: boolean;
  sortOrder: number;
  options: CustomizationOptionDTO[];
};

export type MenuItemDTO = {
  id: string;
  name: string;
  description: string | null;
  basePriceCents: number;
  isAvailable: boolean;
  sortOrder: number;
  customizationGroups: CustomizationGroupDTO[];
};

export type OrderItemOptionDTO = {
  id: string;
  labelSnapshot: string;
  priceDeltaCentsSnapshot: number;
};

export type OrderItemDTO = {
  id: string;
  menuItemId: string;
  nameSnapshot: string;
  quantity: number;
  unitPriceCentsSnapshot: number;
  note: string | null;
  options: OrderItemOptionDTO[];
  lineTotalCents: number;
};

export type OrderDTO = {
  id: string;
  participantName: string;
  note: string | null;
  status: "SUBMITTED" | "PAID" | "CANCELLED";
  createdAt: string;
  items: OrderItemDTO[];
  totalCents: number;
};

export type SessionDTO = {
  id: string;
  slug: string;
  title: string;
  stallName: string;
  organizerName: string;
  paymentInfo: string | null;
  status: "OPEN" | "CLOSED";
  closesAt: string | null;
  createdAt: string;
  isAdmin: boolean;
};

export type SessionDetailResponse = {
  session: SessionDTO;
  menuItems: MenuItemDTO[];
  orders: OrderDTO[];
};

export type CustomizationOptionInput = {
  label: string;
  priceDeltaCents: number;
};

export type CustomizationGroupInput = {
  name: string;
  type: "SINGLE" | "MULTI";
  required: boolean;
  options: CustomizationOptionInput[];
};

export type MenuItemInput = {
  name: string;
  description?: string;
  basePriceCents: number;
  isAvailable?: boolean;
  customizationGroups: CustomizationGroupInput[];
};

export type OrderItemInput = {
  menuItemId: string;
  quantity: number;
  note?: string;
  optionIds: string[];
};

export type OrderInput = {
  participantName: string;
  note?: string;
  items: OrderItemInput[];
};
