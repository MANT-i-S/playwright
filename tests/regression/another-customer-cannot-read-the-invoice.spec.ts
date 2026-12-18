import { expect, test } from '@playwright/test';
import {
  placeOrder,
  readInvoice,
  registerAndSignInCustomer,
  registerAndSignInCustomerWithToolInCart,
} from '../../api-clients/shop-api';

test(
  'another customer cannot read the invoice',
  { tag: ['@regression', '@api'] },
  async ({ request }) => {
    const { billingAddress, accessToken, cartId } = await registerAndSignInCustomerWithToolInCart(request);
    const invoice = await placeOrder(request, accessToken, cartId, billingAddress);
    const otherCustomer = await registerAndSignInCustomer(request);
    const invoiceResponse = await readInvoice(request, otherCustomer.accessToken, invoice.invoiceId);

    expect(invoiceResponse.status()).toBe(404);
  },
);
