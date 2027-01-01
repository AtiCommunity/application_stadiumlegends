import { test } from "@playwright/test";
import { open, serveAll } from "./screens.ts";
test.use({ locale: "fr-FR" });
test("z", async ({ page }) => { await serveAll(page, true);
 for (const [n,w,h] of [["d",1280,720],["p",390,664]] as const) { await page.setViewportSize({width:w,height:h});
  await open(page,"/club"); await page.screenshot({path:`/tmp/c-${n}0.png`}); await page.locator(".ground").getByRole("button",{name:"Composition"}).click(); await page.screenshot({path:`/tmp/c-${n}1.png`}); await page.getByRole("button",{name:"Changer la composition"}).click({timeout:3000}).catch(()=>{}); await page.screenshot({path:`/tmp/c-${n}2.png`}); } });
