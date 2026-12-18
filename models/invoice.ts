export type InvoiceLine = {
  toolProductId: string;
  toolName: string;
  quantity: number;
  unitPrice: number;
  discountedPrice: number | null;
};

export type Invoice = {
  invoiceId: string;
  invoiceNumber: string;
  subtotal: number;
  total: number;
  additionalDiscountAmount: number;
  ecoDiscountAmount: number;
  invoiceLines: InvoiceLine[];
};
