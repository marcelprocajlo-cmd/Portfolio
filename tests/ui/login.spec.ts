import { expect, test, users } from '../../src/fixtures/ui';

test.describe('Login @demo @ui', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.open();
  });

  test('standard user lands on the product list', async ({ page, loginPage, inventoryPage, password }) => {
    await loginPage.login(users.standard, password);

    await expect(page).toHaveURL(/\/inventory\.html$/);
    await expect(inventoryPage.title).toHaveText('Products');
    await expect(inventoryPage.items).toHaveCount(6);
  });

  test('locked out user sees an error and stays on the login page', async ({ page, loginPage, password }) => {
    await loginPage.login(users.lockedOut, password);

    await expect(loginPage.error).toHaveText('Epic sadface: Sorry, this user has been locked out.');
    await expect(page).not.toHaveURL(/inventory/);
  });

  test('wrong password is rejected without revealing which field was wrong', async ({ loginPage }) => {
    await loginPage.login(users.standard, `wrong-${Date.now()}`);

    await expect(loginPage.error).toHaveText(
      'Epic sadface: Username and password do not match any user in this service',
    );
  });

  test('empty username is validated before the request', async ({ loginPage, password }) => {
    await loginPage.login('', password);

    await expect(loginPage.error).toHaveText('Epic sadface: Username is required');
  });

  test('protected page cannot be opened without a session', async ({ page, inventoryPage, loginPage }) => {
    await inventoryPage.open();

    await expect(page).toHaveURL('/');
    await expect(loginPage.error).toHaveText(
      "Epic sadface: You can only access '/inventory.html' when you are logged in.",
    );
  });

  test('logout ends the session', async ({ page, loggedIn, loginPage, inventoryPage }) => {
    await loggedIn.logout();
    await expect(loginPage.submit).toBeVisible();

    await inventoryPage.open();
    await expect(page).toHaveURL('/');
    await expect(loginPage.error).toBeVisible();
  });
});
