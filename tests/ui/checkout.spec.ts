import { type Customer } from '../../src/pages/CheckoutPage';
import { sumCents } from '../../src/pages/price';
import { expect, test } from '../../src/fixtures/ui';

const customer: Customer = { firstName: 'Demo', lastName: 'Tester', postalCode: '50-001' };
const products = ['Sauce Labs Backpack', 'Sauce Labs Fleece Jacket'];

test.describe('Checkout @demo @ui', () => {
  test.beforeEach(async ({ loggedIn, cartPage }) => {
    for (const product of products) await loggedIn.addToCart(product);
    await loggedIn.cartLink.click();
    await cartPage.checkout();
  });

  test('order summary totals are consistent', async ({ checkoutPage }) => {
    await checkoutPage.fillCustomer(customer);

    const summary = await checkoutPage.summary();
    expect(summary.itemPrices).toHaveLength(products.length);
    // Item total equals the sum of line prices, and total equals item total + tax (compared in cents).
    expect(sumCents([summary.subtotal])).toBe(sumCents(summary.itemPrices));
    expect(sumCents([summary.total])).toBe(sumCents([summary.subtotal, summary.tax]));
  });

  test('completed order shows confirmation and empties the cart', async ({ page, checkoutPage, inventoryPage }) => {
    await checkoutPage.fillCustomer(customer);
    await checkoutPage.finish();

    await expect(page).toHaveURL(/\/checkout-complete\.html$/);
    await expect(checkoutPage.completeHeader).toHaveText('Thank you for your order!');
    await expect(inventoryPage.cartBadge).toBeHidden();
  });

  const requiredFields: { missing: keyof Customer; message: string }[] = [
    { missing: 'firstName', message: 'Error: First Name is required' },
    { missing: 'lastName', message: 'Error: Last Name is required' },
    { missing: 'postalCode', message: 'Error: Postal Code is required' },
  ];

  for (const { missing, message } of requiredFields) {
    test(`customer form requires ${missing}`, async ({ page, checkoutPage }) => {
      await checkoutPage.fillCustomer({ ...customer, [missing]: '' });

      await expect(checkoutPage.error).toHaveText(message);
      await expect(page).toHaveURL(/\/checkout-step-one\.html$/);
    });
  }
});
