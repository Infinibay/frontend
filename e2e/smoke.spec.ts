import { test, expect, type Page } from '@playwright/test';

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || 'admin@infinibay.com';
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || '';

test.describe.serial('Infinibay critical E2E smoke suite', () => {
  let page: Page;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext({ ignoreHTTPSErrors: true });
    page = await context.newPage();
  });

  test.afterAll(async () => {
    await page?.context().close();
  });

  test('1. Sign-in succeeds and brand logo loads with HTTP 200', async () => {
    test.skip(
      !ADMIN_PASSWORD,
      'Set E2E_ADMIN_PASSWORD (and optionally E2E_ADMIN_EMAIL) to run authenticated E2E smoke tests.'
    );

    const logoResponses: number[] = [];
    page.on('response', (res) => {
      if (res.url().includes('/images/logo.png') || res.url().includes('logo.png')) {
        logoResponses.push(res.status());
      }
    });

    await page.goto('/auth/sign-in', { waitUntil: 'networkidle' });

    const logo = page.getByAltText(/infinibay logo/i).first();
    await expect(logo).toBeVisible();

    const logoNaturalWidth = await logo.evaluate((img: HTMLImageElement) => img.naturalWidth);
    expect(logoNaturalWidth).toBeGreaterThan(0);

    if (logoResponses.length > 0) {
      expect(logoResponses).toContain(200);
    } else {
      const logoRes = await page.request.get('/images/logo.png');
      expect(logoRes.status()).toBe(200);
    }

    await page.locator('input[type="email"], input[name="email"]').first().fill(ADMIN_EMAIL);
    await page.locator('input[type="password"], input[name="password"]').first().fill(ADMIN_PASSWORD);
    await page.getByRole('button', { name: /sign in/i }).click();

    await page.waitForURL((url) => !url.pathname.startsWith('/auth/sign-in'), {
      timeout: 20_000,
    });

    const token = await page.evaluate(() => window.localStorage.getItem('token'));
    expect(token).toBeTruthy();
  });

  test('2. /overview renders real Host utilization units and no duplicate topbar title', async () => {
    await page.goto('/overview', { waitUntil: 'networkidle' });

    await expect(page.getByText(/host utilization/i).first()).toBeVisible();

    const bodyText = await page.locator('main, body').first().innerText();
    expect(bodyText).not.toMatch(/\b0\s*\/\s*0\s*GB\b/i);
    expect(bodyText).not.toMatch(/\b1\s*\/\s*1\s*GB\b/i);
    expect(bodyText).toMatch(/\b\d+(\.\d+)?\s*(GB|GiB|TB|TiB|MB|MiB|%|cores|vCPU)/i);

    // Topbar should not render a duplicate <h1> matching the leaf breadcrumb ("Overview")
    const header = page.locator('header').first();
    if (await header.count()) {
      const headerH1 = header.locator('h1');
      if (await headerH1.count()) {
        const h1Text = (await headerH1.first().innerText()).trim().toLowerCase();
        const crumbs = await header.locator('nav a, nav span, [aria-label="Breadcrumb"] *').allInnerTexts();
        const leafCrumb = crumbs.map((c) => c.trim().toLowerCase()).filter(Boolean).at(-1);
        expect(h1Text).not.toBe(leafCrumb);
      }
    }
  });

  test('3. Command Palette (Ctrl+K) opens, lists Images & ISOs and Policies, and closes on Escape', async () => {
    await page.keyboard.press('Control+k');

    const dialog = page.locator('[role="dialog"]').first();
    await expect(dialog).toBeVisible();

    await expect(dialog.getByText(/Images & ISOs/i).first()).toBeVisible();
    await expect(dialog.getByText(/Policies/i).first()).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('4. /images & /images?tab=isos unified hub has non-nested Upload ISO buttons', async () => {
    await page.goto('/images', { waitUntil: 'networkidle' });
    await expect(page.getByText(/Images & ISOs/i).first()).toBeVisible();
    await expect(page.getByText(/Golden Images/i).first()).toBeVisible();
    await expect(page.getByText(/Base OS ISOs/i).first()).toBeVisible();

    await page.goto('/images?tab=isos', { waitUntil: 'networkidle' });

    const isoButtons = page.getByRole('button', { name: /(Upload|Replace) ISO/i });
    await expect(isoButtons.first()).toBeVisible();

    // Ensure no invalid nested <button> inside <button> anywhere on the ISOs tab
    const nestedButtons = await page.locator('button button').count();
    expect(nestedButtons).toBe(0);
  });

  test('5. /blueprints/new with Ubuntu selected hides Fedora scripts and 6.G.ii', async () => {
    await page.goto('/blueprints/new', { waitUntil: 'networkidle' });

    // Select Ubuntu as the Operating System
    const osSelect = page.getByLabel(/operating system/i).first();
    if (await osSelect.count()) {
      const tagName = await osSelect.evaluate((el) => el.tagName.toLowerCase());
      if (tagName === 'select') {
        await osSelect.selectOption({ label: 'Ubuntu' });
      } else {
        await osSelect.click();
        await page.getByRole('option', { name: /^Ubuntu$/i }).first().click();
      }
    } else {
      // Fallback for custom Harbor Select trigger
      const trigger = page
        .locator('label', { hasText: /operating system/i })
        .locator('..')
        .locator('button, select, [role="combobox"]')
        .first();
      await trigger.click();
      await page.getByRole('option', { name: /^Ubuntu$/i }).first().click();
    }

    const scriptsTab = page.getByRole('tab', { name: /first-boot scripts/i });
    await expect(scriptsTab).toBeVisible();
    await scriptsTab.click();

    const panel = page.locator('[role="tabpanel"]').first();
    await expect(panel).toBeVisible();

    const panelText = await panel.innerText();
    expect(panelText).not.toMatch(/fedora/i);
    expect(panelText).not.toContain('6.G.ii');
  });

  test('6. /users shows Super Admin badge and /scripts detail loads Monaco without cdn.jsdelivr.net', async () => {
    await page.goto('/users', { waitUntil: 'networkidle' });
    await expect(page.getByText('Super Admin').first()).toBeVisible();

    const cdnRequests: string[] = [];
    const onRequest = (req: { url: () => string }) => {
      if (req.url().includes('cdn.jsdelivr.net')) {
        cdnRequests.push(req.url());
      }
    };
    page.on('request', onRequest);

    try {
      await page.goto('/scripts', { waitUntil: 'networkidle' });
      const scriptsListText = await page.locator('body').innerText();
      expect(scriptsListText).not.toMatch(/internal server error/i);

      // Open the first script card/row if any script exists
      const firstScriptCard = page
        .locator('[data-testid="script-card"], a[href^="/scripts/"], main [role="button"], main table tbody tr')
        .first();

      if (await firstScriptCard.count()) {
        await firstScriptCard.click();
        await page.waitForTimeout(1_500);
        const detailText = await page.locator('body').innerText();
        expect(detailText).not.toMatch(/internal server error/i);
      }

      expect(cdnRequests).toEqual([]);
    } finally {
      page.off('request', onRequest);
    }
  });

  test('7. /desktops/new renders the Host Capacity Impact panel', async () => {
    await page.goto('/desktops/new', { waitUntil: 'networkidle' });

    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toMatch(/internal server error/i);

    // If at least one department exists, the wizard & Host Capacity Impact panel render
    const emptyDeptState = await page.getByText(/no departments yet/i).count();
    if (emptyDeptState === 0) {
      await expect(page.getByText(/host capacity impact/i).first()).toBeVisible({
        timeout: 15_000,
      });
    }
  });

  test('8. Logout clears localStorage tokens and redirects cleanly to /auth/sign-in', async () => {
    const userMenuButton = page.getByRole('button', { name: /open user menu/i });
    await expect(userMenuButton).toBeVisible();
    await userMenuButton.click();

    await page.getByRole('menuitem', { name: /sign out/i }).click();

    await page.waitForURL(/\/auth\/sign-in/, { timeout: 15_000 });

    const remainingTokens = await page.evaluate(() => ({
      token: window.localStorage.getItem('token'),
      refreshToken: window.localStorage.getItem('refreshToken'),
      tokenExpiresAt: window.localStorage.getItem('tokenExpiresAt'),
      socketNamespace: window.localStorage.getItem('socketNamespace'),
    }));

    expect(remainingTokens.token).toBeNull();
    expect(remainingTokens.refreshToken).toBeNull();
    expect(remainingTokens.tokenExpiresAt).toBeNull();
    expect(remainingTokens.socketNamespace).toBeNull();
  });
});
