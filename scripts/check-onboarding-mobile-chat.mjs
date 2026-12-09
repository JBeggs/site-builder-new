/**
 * Mobile onboarding chat layout: first assistant message visible, no horizontal overflow.
 * PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 node scripts/check-onboarding-mobile-chat.mjs
 */
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import path from 'path';

const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3000';
const ARTIFACTS = process.env.ONBOARDING_MOBILE_ARTIFACTS || '/opt/cursor/artifacts';

const VIEWPORTS = [
  { width: 320, height: 568, name: 'iphone-se' },
  { width: 375, height: 667, name: 'iphone-6' },
];

async function measureOverflow(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const body = document.body;
    return {
      docScrollWidth: doc.scrollWidth,
      docClientWidth: doc.clientWidth,
      bodyScrollWidth: body.scrollWidth,
      bodyClientWidth: body.clientWidth,
    };
  });
}

async function firstAssistantFullyVisible(page) {
  return page.evaluate(() => {
    const scroll = document.querySelector('[data-testid="onboarding-messages-scroll"]');
    const msg = document.querySelector('[data-testid="onboarding-first-assistant-message"]');
    if (!scroll || !msg) return { ok: false, reason: 'missing_elements' };
    const sr = scroll.getBoundingClientRect();
    const mr = msg.getBoundingClientRect();
    const tol = 2;
    return {
      ok: mr.top >= sr.top - tol && mr.bottom <= sr.bottom + tol,
      scrollTop: scroll.scrollTop,
      msgTop: mr.top,
      msgBottom: mr.bottom,
      viewTop: sr.top,
      viewBottom: sr.bottom,
    };
  });
}

async function runViewport(browser, vp) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    colorScheme: 'dark',
  });
  const page = await context.newPage();
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="onboarding-chat-card"]', { timeout: 60_000 });
  await page.waitForSelector('[data-testid="onboarding-first-assistant-message"]', {
    timeout: 60_000,
  });
  await page.waitForTimeout(400);

  const overflow = await measureOverflow(page);
  const visible = await firstAssistantFullyVisible(page);

  if (vp.name === 'iphone-6') {
    mkdirSync(ARTIFACTS, { recursive: true });
    const shot = path.join(ARTIFACTS, 'onboarding-mobile-chat-375x667-after.png');
    await page.screenshot({ path: shot, fullPage: false });
    writeFileSync(
      path.join(ARTIFACTS, 'onboarding-mobile-chat-375x667-after.meta.json'),
      JSON.stringify({ overflow, visible }, null, 2)
    );
    console.log('screenshot:', shot);
  }

  await context.close();

  const overflowBad =
    overflow.docScrollWidth > overflow.docClientWidth + 1 ||
    overflow.bodyScrollWidth > overflow.bodyClientWidth + 1;

  if (overflowBad) {
    throw new Error(
      `${vp.name} horizontal overflow: doc ${overflow.docScrollWidth}/${overflow.docClientWidth} body ${overflow.bodyScrollWidth}/${overflow.bodyClientWidth}`
    );
  }
  if (!visible.ok) {
    throw new Error(`${vp.name} first assistant not fully visible: ${JSON.stringify(visible)}`);
  }
  console.log(`ok ${vp.name} ${vp.width}x${vp.height}`);
}

async function main() {
  const browser = await chromium.launch();
  try {
    for (const vp of VIEWPORTS) {
      await runViewport(browser, vp);
    }
    console.log('onboarding mobile chat layout OK');
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});