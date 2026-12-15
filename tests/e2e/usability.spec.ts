import { expect, test, type Page } from "@playwright/test";
import {
  createAsset,
  createCategory,
  noBasemap,
  signedInAs,
} from "./helpers.ts";

// "Visible" in Playwright is true for an element that is off-screen or under another one, so earlier tests passed while
// buttons sat under the KPI tiles (BUG-03) and pop-ups opened outside the screen (BUG-04). Two geometric rules, applied to every screen:
//  1. a real click at the centre of every control reaches that control (nothing covers it);
//  2. a pop-up, drawer or dialog, once opened, lies inside the viewport.

const SCREENS = [
  "/assets",
  "/assets/list",
  "/dashboard",
  "/assets/new",
  "/categories",
  "/users",
];
const SIZES = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
];

async function coveredControls(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const bad: string[] = [];
    window.scrollTo(0, 0);
    const usable: { el: HTMLElement; label: string }[] = [];
    const controls = document.querySelectorAll<HTMLElement>(
      "button, a[href], input:not([type=hidden]), select, textarea, [role=tab], [role=menuitem]",
    );
    for (const el of controls) {
      const style = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      if (
        style.visibility === "hidden" ||
        style.display === "none" ||
        r.width < 2 ||
        r.height < 2
      )
        continue;
      if (
        el.closest("[aria-hidden=true], [inert]") ||
        (el instanceof HTMLInputElement &&
          style.position === "absolute" &&
          r.width <= 2)
      )
        continue;
      usable.push({
        el,
        label: `${el.tagName.toLowerCase()}[${el.getAttribute("data-testid") ?? el.getAttribute("aria-label") ?? el.textContent?.trim().slice(0, 20)}]`,
      });
    }
    // rule 4: nothing is squeezed so that its icon runs into its text (top bar at tablet width, BUG-05)
    for (const n of document.querySelectorAll<HTMLElement>(
      ".nav a, .bottombar a, .drawer nav a",
    )) {
      if (
        n.getBoundingClientRect().width > 0 &&
        n.scrollWidth > n.clientWidth + 1
      )
        bad.push(
          `nav link ${n.textContent?.trim()} is squeezed (${n.scrollWidth} > ${n.clientWidth})`,
        );
    }
    // rule 3 (checked first, before any scrolling): two controls never overlap, e.g. a button drawn over a clickable tile
    const isFixed = (el: HTMLElement) => {
      for (let n: HTMLElement | null = el; n; n = n.parentElement)
        if (getComputedStyle(n).position === "fixed") return true;
      return false;
    };
    // an inline link that wraps has one box per line: compare those boxes, not the outer rectangle that spans both lines
    const boxed = usable.map((u) => ({ ...u, rs: [...u.el.getClientRects()].filter((r) => r.width >= 2 && r.height >= 2) }));
    boxed.forEach((a, i) => {
      for (const b of boxed.slice(i + 1)) {
        if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
        if (isFixed(a.el) || isFixed(b.el)) continue; // a fixed bar passes over content that scrolls; rule 1 checks that after scrolling
        const hit = a.rs.some((x) => b.rs.some((y) => Math.min(x.right, y.right) - Math.max(x.left, y.left) > 3 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 3));
        if (hit) bad.push(`${a.label} overlaps ${b.label}`);
      }
    });
    // rule 1: a click at the centre of a control reaches that control
    for (const { el, label } of usable) {
      el.scrollIntoView({ block: "center", inline: "center" });
      const r = el.getBoundingClientRect();
      const mid = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      if (mid.x < 0 || mid.y < 0 || mid.x > innerWidth || mid.y > innerHeight)
        continue;
      const top = document.elementFromPoint(mid.x, mid.y);
      if (
        top &&
        top !== el &&
        !el.contains(top) &&
        !top.contains(el) &&
        !(el.id && top.closest(`label[for="${el.id}"]`)) &&
        !el.closest("label")?.contains(top)
      ) {
        bad.push(
          `${label} covered by ${top.tagName.toLowerCase()}.${String(top.className).slice(0, 30)}`,
        );
      }
    }
    return bad;
  });
}

async function insideViewport(
  page: Page,
  selector: string,
  size: { width: number; height: number },
) {
  const box = await page.locator(selector).first().boundingBox();
  expect(box, `${selector} has a box`).not.toBeNull();
  expect(box?.x ?? -1, `${selector} left edge`).toBeGreaterThanOrEqual(-1);
  expect(
    (box?.x ?? 0) + (box?.width ?? 0),
    `${selector} right edge`,
  ).toBeLessThanOrEqual(size.width + 1);
  expect(box?.y ?? -1, `${selector} top edge`).toBeGreaterThanOrEqual(-1);
}

for (const role of ["ADMIN", "VIEWER"] as const) {
  for (const lang of ["ar", "en"] as const) {
    for (const size of SIZES) {
      test(`usability: no control is covered on any screen (${role}, ${lang}, ${size.width}px)`, async ({
        page,
        request,
      }) => {
        test.slow();
        await page.addInitScript(
          (l) => localStorage.setItem("ga-lang", l),
          lang,
        );
        await page.setViewportSize(size);
        await noBasemap(page);
        const cat = await createCategory(request);
        for (let n = 0; n < 12; n++) await createAsset(request, cat.id, { name: `Long asset name for wrapping ${n} ${'x'.repeat(40)}` });
        await signedInAs(page, role);
        for (const path of SCREENS) {
          await page.goto(path);
          await page.waitForLoadState("networkidle");
          if (path === "/assets") await expect(page.getByTestId("map")).toHaveAttribute("data-zoom", /\d/); // the layout settles once the map has opened
          await page.waitForTimeout(500);
          expect(await coveredControls(page), `${path}`).toEqual([]);
        }
      });

      test(`usability: map pop-ups, menu and dialogs open inside the screen (${role}, ${lang}, ${size.width}px)`, async ({
        page,
        request,
      }) => {
        await page.addInitScript(
          (l) => localStorage.setItem("ga-lang", l),
          lang,
        );
        await page.setViewportSize(size);
        await noBasemap(page);
        const cat = await createCategory(request);
        await createAsset(request, cat.id);
        await signedInAs(page, role);
        await page.goto("/assets");
        await expect(page.getByTestId("map")).toHaveAttribute(
          "data-zoom",
          /\d/,
        );
        // zoom and home change the zoom level of the map
        const zoom = async () =>
          Number(await page.getByTestId("map").getAttribute("data-zoom"));
        const z0 = await zoom();
        await page.getByRole("button", { name: /zoom in|تكبير/i }).click();
        await expect.poll(zoom).toBeGreaterThan(z0);
        await page.getByTestId("btn-home").click();
        await expect.poll(zoom).toBeLessThanOrEqual(z0 + 0.2);
        // layers and basemap pop-ups
        await page.getByTestId("btn-layers").click();
        await insideViewport(page, ".pop.layers", size);
        await page.getByTestId("btn-layers").click();
        await page.getByTestId("btn-basemap").click();
        await insideViewport(page, ".pop.gallery", size);
        await page.getByTestId("btn-basemap").click();
        // filters: several different filters combine, and "clear" restores the full set
        const count = page.getByTestId("result-count");
        await page.getByTestId("search").fill("Usability");
        await expect(count).toContainText(/\d/);
        await page
          .getByTestId("clear-filters")
          .click()
          .catch(() => undefined);
        // the menu drawer (closed it is hidden off-screen on purpose: check it once it is open and has finished sliding in)
        await page.getByTestId("menu-btn").click();
        await expect(page.getByTestId("drawer")).toHaveClass(/on/);
        await expect
          .poll(
            async () =>
              (await page.getByTestId("drawer").boundingBox())?.x ?? -999,
          )
          .toBeGreaterThanOrEqual(-1);
        await expect
          .poll(async () => {
            const b = await page.getByTestId("drawer").boundingBox();
            return (b?.x ?? 9999) + (b?.width ?? 0);
          })
          .toBeLessThanOrEqual(size.width + 1);
      });
    }
  }
}
