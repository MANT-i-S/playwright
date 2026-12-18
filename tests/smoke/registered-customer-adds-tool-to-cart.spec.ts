import { expect, test, type Page } from '@playwright/test';
import { registerAndSignInCustomer } from '../../api-clients/shop-api';
import { signIn } from '../../website-actions/sign-in';

function toolNameOnCartLine(toolName: string): RegExp {
  const escapedToolName = toolName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // The cart line keeps a trailing nbsp, and a location offer can append a discount.
  return new RegExp(`^${escapedToolName}(?:\\s-\\d+(?:\\.\\d+)?%)?\\s*$`);
}

async function toolForSaleOnCatalogPage(page: Page): Promise<{ toolName: string; toolProductId: string }> {
  await expect(page.getByRole('button', { name: 'Page-1', exact: true })).toBeVisible();
  const inStockProductLinks = page.getByRole('link').filter({
    has: page.getByTestId('product-name'),
    hasNot: page.getByTestId('out-of-stock'),
  });
  await expect.poll(async () => inStockProductLinks.count()).toBeGreaterThan(0);
  const inStockTools = await inStockProductLinks.evaluateAll((links) =>
    links.map((link) => ({
      toolName: link.querySelector('[data-test="product-name"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      toolProductId: link.getAttribute('data-test')?.replace(/^product-/, '') ?? '',
    })),
  );
  const toolForSale = inStockTools[Math.floor(Math.random() * inStockTools.length)];
  if (!toolForSale?.toolName || !toolForSale.toolProductId) {
    throw new Error('In-stock product is missing its name.');
  }
  return toolForSale;
}

test(
  'registered customer adds a tool to the cart',
  { tag: ['@smoke', '@api-ui'] },
  async ({ page, request }) => {
    const { registeredCustomer } = await registerAndSignInCustomer(request);

    // API setup ends. The customer adds a tool to the cart.
    await signIn(page, registeredCustomer.accountEmail, registeredCustomer.accountPassword);
    await page.goto('/');
    await expect(page.getByTestId('cart-quantity')).toHaveCount(0);

    const toolForSale = await toolForSaleOnCatalogPage(page);
    await page.getByTestId(`product-${toolForSale.toolProductId}`).click();
    await page.getByTestId('add-to-cart').click();
    await expect(page.getByTestId('cart-quantity')).toHaveText('1');
    await page.getByTestId('nav-cart').click();
    await expect(page.getByTestId('product-title')).toHaveText(toolNameOnCartLine(toolForSale.toolName));
    await expect(page.getByTestId('product-quantity')).toHaveValue('1');
  },
);
