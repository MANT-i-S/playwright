import { expect, type Page } from '@playwright/test';

async function fillPassword(page: Page, accountPassword: string): Promise<void> {
  // Playwright's fill() titles the report step with the typed value. Setting the
  // field here keeps the password out of that title.
  await page.getByTestId('password').evaluate((element, password) => {
    if (!(element instanceof HTMLInputElement))
      throw new Error('Password field is not an input.');
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    if (!setValue)
      throw new Error('Cannot set the password field.');
    element.focus();
    setValue.call(element, password);
    element.dispatchEvent(new InputEvent('input', { bubbles: true, data: password, inputType: 'insertText' }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  }, accountPassword);
}

export async function signIn(page: Page, accountEmail: string, accountPassword: string) {
  await page.goto('/auth/login');
  await page.getByTestId('email').fill(accountEmail);
  await fillPassword(page, accountPassword);
  await page.getByTestId('login-submit').click();
  await expect(page.getByRole('heading', { name: 'My account' })).toBeVisible();
}
