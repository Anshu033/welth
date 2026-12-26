import { defaultCategories } from "@/data/categories";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export const formatMoney = (value) => money.format(Number(value) || 0);

export const formatSigned = (value) =>
  `${value < 0 ? "-" : "+"}${money.format(Math.abs(Number(value) || 0))}`;

export const categoryName = (id) =>
  defaultCategories.find((c) => c.id === id)?.name ?? id;

// Store picked days at local noon so the calendar day survives time-zone conversion.
export const fromDateInput = (value) => {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
};

export const toDateInput = (date) => {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
