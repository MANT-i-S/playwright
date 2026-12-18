import { expect, test } from '@playwright/test';
import { placeOrder, registerAndSignInCustomerWithToolInCart } from '../../api-clients/shop-api';
import { signIn } from '../../website-actions/sign-in';

function toolNameOnInvoice(toolName: string): RegExp {
  const escapedToolName = toolName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // The product cell keeps a trailing nbsp, and a discount or a rental note can follow the name.
  return new RegExp(`^${escapedToolName}(?:\\s-\\d+(?:\\.\\d+)?%)?(?:\\s+Item for rent, price per hour)?\\s*$`);
}

function invoiceTotalOnList(invoiceTotal: number): string {
  return `$${invoiceTotal.toFixed(2)}`;
}

function invoiceTotalOnDetail(invoiceTotal: number): string {
  return `$ ${invoiceTotal.toFixed(2)}`;
}

test(
  'registered customer sees the invoice',
  { tag: ['@regression', '@api-ui'] },
  async ({ page, request }) => {
    const { billingAddress, registeredCustomer, accessToken, cartId, toolForSale } =
      await registerAndSignInCustomerWithToolInCart(request);
    const invoice = await placeOrder(request, accessToken, cartId, billingAddress);

    // API setup ends. The customer signs in and opens that invoice.
    await signIn(page, registeredCustomer.accountEmail, registeredCustomer.accountPassword);
    await page.getByTestId('nav-invoices').click();
    const invoiceRow = page.getByRole('row').filter({
      has: page.getByRole('cell', { name: invoice.invoiceNumber, exact: true }),
    });
    await expect(invoiceRow.getByRole('cell', { name: invoiceTotalOnList(invoice.total), exact: true })).toBeVisible();
    await invoiceRow.getByRole('link', { name: 'Details' }).click();
    await expect(page.getByTestId('invoice-number')).toHaveValue(invoice.invoiceNumber);
    await expect(page.getByRole('cell', { name: toolNameOnInvoice(toolForSale.toolName) })).toBeVisible();
    await expect(page.locator('#total')).toHaveValue(invoiceTotalOnDetail(invoice.total));
  },
);
