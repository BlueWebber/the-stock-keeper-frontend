// The backend's response shapes (Api/Contracts). Times are Cairo wall-clock time without an offset.

type Role = "Customer" | "Supplier";

type Person = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  note: string | null;
};

type Product = {
  id: string;
  name: string;
  quantityInStorage: number;
  sellPrice: number;
  note: string | null;
  lastRestock: string | null; // yyyy-MM-dd
  nextRestock: string | null;
  // Opaque: sent back unchanged with each invoice line, so the server can refuse a stale draft.
  version: number;
};

type InvoiceSummary = {
  id: string;
  // Exactly one of the two: a sale has our number, a purchase the supplier's.
  sellNumber: number | null;
  buyNumber: string | null;
  issueDate: string;
  counterpartyName: string;
  net: number;
  tax: number;
  total: number;
};

export type { Role, Person, Product, InvoiceSummary };
