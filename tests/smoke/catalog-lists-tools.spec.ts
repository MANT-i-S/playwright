import { expect, test } from '@playwright/test';
import { readCatalogTools } from '../../api-clients/shop-api';

test('catalog lists tools', { tag: ['@smoke', '@api'] }, async ({ request }) => {
  const catalogTools = await readCatalogTools(request);

  expect(catalogTools.length).toBeGreaterThan(0);
  for (const catalogTool of catalogTools) {
    expect(catalogTool.toolProductId).toEqual(expect.stringMatching(/\S/));
    expect(catalogTool.toolName).toEqual(expect.stringMatching(/\S/));
  }
});
