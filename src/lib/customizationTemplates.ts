/** Quick-add presets for common Singapore hawker customizations, used in the menu editor. */
export const CUSTOMIZATION_TEMPLATES: {
  name: string;
  type: "SINGLE" | "MULTI";
  required: boolean;
  options: { label: string; priceDeltaCents: number }[];
}[] = [
  {
    name: "Add-ons",
    type: "MULTI",
    required: false,
    options: [
      { label: "Add Egg", priceDeltaCents: 100 },
      { label: "Add Meat", priceDeltaCents: 150 },
      { label: "Add Vegetable", priceDeltaCents: 100 },
      { label: "Extra Rice", priceDeltaCents: 100 },
    ],
  },
  {
    name: "Spice Level",
    type: "SINGLE",
    required: false,
    options: [
      { label: "No Spice", priceDeltaCents: 0 },
      { label: "Mild", priceDeltaCents: 0 },
      { label: "Spicy", priceDeltaCents: 0 },
    ],
  },
  {
    name: "Preferences",
    type: "MULTI",
    required: false,
    options: [
      { label: "No Onion", priceDeltaCents: 0 },
      { label: "No Chili", priceDeltaCents: 0 },
      { label: "Less Oily", priceDeltaCents: 0 },
      { label: "No Coriander", priceDeltaCents: 0 },
    ],
  },
  {
    name: "Portion Size",
    type: "SINGLE",
    required: false,
    options: [
      { label: "Regular", priceDeltaCents: 0 },
      { label: "Large", priceDeltaCents: 150 },
    ],
  },
];
