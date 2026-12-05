const { test, expect } = require('@playwright/test');

test.describe('Shady Meadows high-risk booking validation', () => {
  test('AUTO-01 valid future availability returns rooms', async ({ page }) => {
    await page.goto('/');
    const inputs = page.locator('input').first().locator('xpath=..').locator('input');
    const allInputs = page.locator('input');
    await allInputs.nth(0).fill('12/03/2027');
    await allInputs.nth(1).fill('14/03/2027');
    const responsePromise = page.waitForResponse(r => r.url().includes('/ui-api/room?') && r.request().method() === 'GET');
    await page.getByRole('button', { name: 'Check Availability' }).click();
    const response = await responsePromise;
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.rooms.length).toBeGreaterThan(0);
    await expect(page.getByText('Single', { exact: true }).first()).toBeVisible();
  });

  test('AUTO-02 checkout before check-in is rejected before API call', async ({ page }) => {
    await page.goto('/');
    const allInputs = page.locator('input');
    await allInputs.nth(0).fill('12/04/2027');
    await allInputs.nth(1).fill('10/04/2027');
    let availabilityCalled = false;
    page.on('request', r => { if (r.url().includes('/ui-api/room?')) availabilityCalled = true; });
    await page.getByRole('button', { name: 'Check Availability' }).click();
    await expect(page.getByText(/checkout.*after.*check.?in|invalid date range/i)).toBeVisible();
    expect(availabilityCalled).toBe(false);
  });

  test('AUTO-03 past stay dates are rejected before API call', async ({ page }) => {
    await page.goto('/');
    const allInputs = page.locator('input');
    await allInputs.nth(0).fill('01/01/2020');
    await allInputs.nth(1).fill('02/01/2020');
    let availabilityCalled = false;
    page.on('request', r => { if (r.url().includes('/ui-api/room?')) availabilityCalled = true; });
    await page.getByRole('button', { name: 'Check Availability' }).click();
    await expect(page.getByText(/past|today or later|invalid date/i)).toBeVisible();
    expect(availabilityCalled).toBe(false);
  });

  test('AUTO-04 empty reservation is rejected and no booking is created', async ({ page }) => {
    await page.goto('/reservation/1?checkin=2027-03-12&checkout=2027-03-14');
    await page.getByRole('button', { name: 'Reserve Now' }).click();
    const responsePromise = page.waitForResponse(r => r.url().endsWith('/ui-api/booking') && r.request().method() === 'POST');
    await page.getByRole('button', { name: 'Reserve Now' }).click();
    const response = await responsePromise;
    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body.errors).toEqual(expect.arrayContaining(['Firstname should not be blank', 'Lastname should not be blank']));
    await expect(page.getByText('Firstname should not be blank')).toBeVisible();
  });
});
