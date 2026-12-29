import { test as base, expect } from '@playwright/test';
import { requireEnv } from '../config/env';
import { CartPage } from '../pages/CartPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import { InventoryPage } from '../pages/InventoryPage';
import { LoginPage } from '../pages/LoginPage';

/** Sauce Demo test accounts. Usernames are test data; the shared password comes from the environment. */
export const users = {
  standard: 'standard_user',
  lockedOut: 'locked_out_user',
} as const;

type UiFixtures = {
  password: string;
  loginPage: LoginPage;
  inventoryPage: InventoryPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  /** Inventory page with `standard_user` already signed in. */
  loggedIn: InventoryPage;
};

export const test = base.extend<UiFixtures>({
  password: async ({}, use) => {
    await use(requireEnv('SAUCE_DEMO_PASSWORD'));
  },
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  inventoryPage: async ({ page }, use) => {
    await use(new InventoryPage(page));
  },
  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },
  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },
  loggedIn: async ({ loginPage, inventoryPage, password }, use) => {
    await loginPage.open();
    await loginPage.login(users.standard, password);
    await expect(inventoryPage.title).toHaveText('Products');
    await use(inventoryPage);
  },
});

export { expect };
