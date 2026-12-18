import { expect, request as newApiRequest, test } from '@playwright/test';
import { readCatalogTools, readTool } from '../../api-clients/shop-api';

function toolNameOnProductPage(toolName: string): RegExp {
  const escapedToolName = toolName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // An eco tool appends a badge after the name.
  return new RegExp(`^\\s*${escapedToolName}(?:\\s|$)`);
}

const catalogRequest = await newApiRequest.newContext();
const catalogTools = await readCatalogTools(catalogRequest);
await catalogRequest.dispose();
if (catalogTools.length === 0) {
  throw new Error('The catalog returned no tools.');
}

for (const catalogTool of catalogTools) {
  test(
    `customer sees the specs for ${catalogTool.toolName}`,
    { tag: ['@regression', '@api-ui'] },
    async ({ page, request }) => {
      const tool = await readTool(request, catalogTool.toolProductId);

      // API setup ends. The customer opens that tool.
      await page.goto(`/product/${tool.toolProductId}`);
      await expect(page.getByTestId('product-name')).toHaveText(toolNameOnProductPage(tool.toolName));
      await expect(page.getByTestId('spec-row')).toHaveCount(tool.toolSpecs.length);

      for (const toolSpec of tool.toolSpecs) {
        const specRow = page.getByTestId('spec-row').filter({
          has: page.getByTestId('spec-name').getByText(toolSpec.specName, { exact: true }),
        });
        await expect(specRow.getByTestId('spec-name')).toHaveText(toolSpec.specName);
        await expect(specRow.getByTestId('spec-value-text')).toHaveText(toolSpec.specValue);
        if (toolSpec.specUnit === null) {
          await expect(specRow.getByTestId('spec-unit')).toHaveCount(0);
        } else {
          await expect(specRow.getByTestId('spec-unit')).toHaveText(toolSpec.specUnit);
        }
      }
    },
  );
}
