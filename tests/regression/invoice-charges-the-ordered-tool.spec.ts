import { expect, test } from '@playwright/test';
import { placeOrder, registerAndSignInCustomerWithToolInCart } from '../../api-clients/shop-api';

function priceInCents(price: number): number {
  return Math.round(price * 100);
}

test('invoice charges the ordered tool', { tag: ['@regression', '@api'] }, async ({ request }) => {
  const { billingAddress, accessToken, cartId, toolForSale } =
    await registerAndSignInCustomerWithToolInCart(request);
  const invoice = await placeOrder(request, accessToken, cartId, billingAddress);

  expect(invoice.invoiceLines).toHaveLength(1);
  const invoiceLine = invoice.invoiceLines[0];
  const chargedUnitPrice = invoiceLine.discountedPrice ?? invoiceLine.unitPrice;
  expect(invoiceLine.toolProductId).toBe(toolForSale.toolProductId);
  expect(invoiceLine.toolName).toBe(toolForSale.toolName);
  expect(invoiceLine.quantity).toBe(1);
  expect(invoiceLine.unitPrice).toBe(toolForSale.toolPrice);
  expect(priceInCents(invoice.subtotal)).toBe(priceInCents(chargedUnitPrice * invoiceLine.quantity));
  expect(priceInCents(invoice.total)).toBe(
    priceInCents(invoice.subtotal - invoice.additionalDiscountAmount - invoice.ecoDiscountAmount),
  );
});
