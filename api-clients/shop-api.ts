import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import type { BillingAddress } from '../models/billing-address';
import { newRegisteredCustomer, type RegisteredCustomer } from '../models/customer';
import type { Invoice } from '../models/invoice';
import type { Tool } from '../models/tool';
import { settings } from '../test-setup/settings';

function apiRequestUrl(apiPath: string): string {
  return new URL(apiPath, settings.apiUrl).href;
}

export type ToolForSale = {
  toolProductId: string;
  toolName: string;
  toolPrice: number;
};

export type CustomerWithToolInCart = {
  billingAddress: BillingAddress;
  registeredCustomer: RegisteredCustomer;
  accessToken: string;
  cartId: string;
  toolForSale: ToolForSale;
};

type CatalogProduct = {
  id: string;
  name: string;
  price: number;
  in_stock: boolean;
};

type CatalogPage = {
  last_page: number;
  data: CatalogProduct[];
};

type ProductDetail = {
  id: string;
  name: string;
  specs: {
    spec_name: string;
    spec_value: string;
    spec_unit: string | null;
  }[];
};

export type CatalogTool = {
  toolProductId: string;
  toolName: string;
};

async function readCatalogPage(request: APIRequestContext, pageNumber: number): Promise<CatalogPage> {
  const catalogResponse = await request.get(apiRequestUrl('/products'), { params: { page: pageNumber } });
  return parseOkHttpJson<CatalogPage>(catalogResponse);
}

async function readCatalogProducts(request: APIRequestContext): Promise<CatalogProduct[]> {
  const firstCatalogPage = await readCatalogPage(request, 1);
  const catalogProducts = [...firstCatalogPage.data];
  for (let pageNumber = 2; pageNumber <= firstCatalogPage.last_page; pageNumber += 1) {
    const catalogPage = await readCatalogPage(request, pageNumber);
    catalogProducts.push(...catalogPage.data);
  }
  return catalogProducts;
}

export async function readCatalogTools(request: APIRequestContext): Promise<CatalogTool[]> {
  const catalogProducts = await readCatalogProducts(request);
  return catalogProducts.map((catalogProduct) => ({
    toolProductId: catalogProduct.id,
    toolName: catalogProduct.name,
  }));
}

async function chooseToolForSale(request: APIRequestContext): Promise<ToolForSale> {
  const toolsForSale = (await readCatalogProducts(request))
    .filter((catalogProduct) => catalogProduct.in_stock)
    .map((catalogProduct) => ({
      toolProductId: catalogProduct.id,
      toolName: catalogProduct.name,
      toolPrice: catalogProduct.price,
    }));
  if (toolsForSale.length === 0) {
    throw new Error('No tool for sale.');
  }
  return toolsForSale[Math.floor(Math.random() * toolsForSale.length)];
}

export async function readTool(request: APIRequestContext, toolProductId: string): Promise<Tool> {
  const productResponse = await request.get(apiRequestUrl(`/products/${toolProductId}`));
  const productDetail = await parseOkHttpJson<ProductDetail>(productResponse);
  if (!Array.isArray(productDetail.specs)) {
    throw new Error(`${productDetail.name} has no specs.`);
  }
  return {
    toolProductId: productDetail.id,
    toolName: productDetail.name,
    toolSpecs: productDetail.specs.map((productSpec) => ({
      specName: productSpec.spec_name,
      specValue: productSpec.spec_value,
      specUnit: productSpec.spec_unit,
    })),
  };
}

// The shop checks the billing city and state against its postcode lookup.
const billingCountry = 'NL';
const billingPostcode = '1011AB';

async function lookupBillingAddress(request: APIRequestContext): Promise<BillingAddress> {
  const postcodeLookupResponse = await request.get(apiRequestUrl('/postcode-lookup'), {
    params: { country: billingCountry, postcode: billingPostcode },
  });
  return parseOkHttpJson<BillingAddress>(postcodeLookupResponse);
}

async function registerCustomer(
  request: APIRequestContext,
  billingAddress: BillingAddress,
): Promise<RegisteredCustomer> {
  const registeredCustomer = newRegisteredCustomer();
  const registerCustomerResponse = await request.post(apiRequestUrl('/users/register'), {
    data: {
      first_name: registeredCustomer.firstName,
      last_name: registeredCustomer.lastName,
      dob: registeredCustomer.dateOfBirth,
      phone: registeredCustomer.phone,
      email: registeredCustomer.accountEmail,
      password: registeredCustomer.accountPassword,
      address: {
        street: billingAddress.street,
        city: billingAddress.city,
        state: billingAddress.state,
        country: billingAddress.country,
        postal_code: billingAddress.postcode,
      },
    },
  });
  await parseOkHttpJson(registerCustomerResponse);
  return registeredCustomer;
}

async function signInCustomer(
  request: APIRequestContext,
  registeredCustomer: RegisteredCustomer,
): Promise<string> {
  const loginResponse = await request.post(apiRequestUrl('/users/login'), {
    data: {
      email: registeredCustomer.accountEmail,
      password: registeredCustomer.accountPassword,
    },
  });
  const loginBody = await parseOkHttpJson<{ access_token: string }>(loginResponse);
  return loginBody.access_token;
}

async function createCartId(request: APIRequestContext): Promise<string> {
  const createCartResponse = await request.post(apiRequestUrl('/carts'), { data: {} });
  const createdCart = await parseOkHttpJson<{ id: string }>(createCartResponse);
  return createdCart.id;
}

async function addToolToCart(
  request: APIRequestContext,
  cartId: string,
  toolProductId: string,
): Promise<void> {
  const addToolToCartResponse = await request.post(apiRequestUrl(`/carts/${cartId}`), {
    data: { product_id: toolProductId, quantity: 1 },
  });
  await parseOkHttpJson(addToolToCartResponse);
}

export async function registerAndSignInCustomer(
  request: APIRequestContext,
): Promise<{
  billingAddress: BillingAddress;
  registeredCustomer: RegisteredCustomer;
  accessToken: string;
}> {
  const billingAddress = await lookupBillingAddress(request);
  const registeredCustomer = await registerCustomer(request, billingAddress);
  const accessToken = await signInCustomer(request, registeredCustomer);
  return { billingAddress, registeredCustomer, accessToken };
}

export async function registerAndSignInCustomerWithToolInCart(
  request: APIRequestContext,
): Promise<CustomerWithToolInCart> {
  const { billingAddress, registeredCustomer, accessToken } = await registerAndSignInCustomer(request);
  const toolForSale = await chooseToolForSale(request);
  const cartId = await createCartId(request);
  await addToolToCart(request, cartId, toolForSale.toolProductId);
  const customerWithToolInCart: CustomerWithToolInCart = {
    billingAddress,
    registeredCustomer,
    accessToken,
    cartId,
    toolForSale,
  };
  return customerWithToolInCart;
}

async function submitOrder(
  request: APIRequestContext,
  accessToken: string,
  cartId: string,
  billingAddress: BillingAddress,
): Promise<APIResponse> {
  const submitOrderResponse = await request.post(apiRequestUrl('/invoices'), {
    headers: { Authorization: `Bearer ${accessToken}` },
    data: {
      billing_street: billingAddress.street,
      billing_city: billingAddress.city,
      billing_state: billingAddress.state,
      billing_country: billingAddress.country,
      billing_postal_code: billingAddress.postcode,
      payment_method: 'cash-on-delivery',
      payment_details: {},
      cart_id: cartId,
    },
  });
  return submitOrderResponse;
}

export async function placeOrder(
  request: APIRequestContext,
  accessToken: string,
  cartId: string,
  billingAddress: BillingAddress,
): Promise<Invoice> {
  const createInvoiceResponse = await submitOrder(request, accessToken, cartId, billingAddress);
  const createdInvoice = await parseOkHttpJson<{ id: string }>(createInvoiceResponse);
  const invoiceResponse = await readInvoice(request, accessToken, createdInvoice.id);
  const ownedInvoice = await parseOkHttpJson<{
    id: string;
    invoice_number: string;
    subtotal: number;
    total: number;
    additional_discount_amount: number | null;
    eco_discount_amount: number | null;
    invoicelines: {
      product_id: string;
      quantity: number;
      unit_price: number;
      discounted_price: number | null;
      product: { name: string };
    }[];
  }>(invoiceResponse);
  return {
    invoiceId: ownedInvoice.id,
    invoiceNumber: ownedInvoice.invoice_number,
    subtotal: ownedInvoice.subtotal,
    total: ownedInvoice.total,
    additionalDiscountAmount: ownedInvoice.additional_discount_amount ?? 0,
    ecoDiscountAmount: ownedInvoice.eco_discount_amount ?? 0,
    invoiceLines: ownedInvoice.invoicelines.map((invoiceLine) => ({
      toolProductId: invoiceLine.product_id,
      toolName: invoiceLine.product.name,
      quantity: invoiceLine.quantity,
      unitPrice: invoiceLine.unit_price,
      discountedPrice: invoiceLine.discounted_price,
    })),
  };
}

export async function readInvoice(
  request: APIRequestContext,
  accessToken: string,
  invoiceId: string,
): Promise<APIResponse> {
  return request.get(apiRequestUrl(`/invoices/${invoiceId}`), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

async function parseOkHttpJson<T>(httpResponseToParse: APIResponse): Promise<T> {
  await expect(httpResponseToParse).toBeOK();
  return httpResponseToParse.json();
}
