import { expect, test } from '@playwright/test';
import { registerAndSignInCustomer } from '../../api-clients/shop-api';
import { signIn } from '../../website-actions/sign-in';

test('registered customer signs in', { tag: ['@smoke', '@api-ui'] }, async ({ page, request }) => {
  const { registeredCustomer } = await registerAndSignInCustomer(request);

  // API setup ends. The customer signs in.
  await signIn(page, registeredCustomer.accountEmail, registeredCustomer.accountPassword);
  await expect(page.getByTestId('nav-invoices')).toBeVisible();
});
