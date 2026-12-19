"""Render prepared, fixed portfolio HTML into the app's downloadable PDF.
Run from the project root after `bun scripts/render-portfolio-pdf.tsx`.
The browser is needed only here, never in the deployed app.
"""
import asyncio
import os
from pathlib import Path
from playwright.async_api import async_playwright, expect

async def main():
    work = Path(os.environ.get("PDF_WORK_DIR", "/tmp/portfolio-pdf"))
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=True)
        page = await browser.new_page(viewport={"width": 1280, "height": 1800})
        try:
            await page.set_content((work / "portfolio.html").read_text(), wait_until="load")
            await expect(page.get_by_role("heading", name="المقدمة", exact=True)).to_be_visible()
            await page.evaluate("""async () => {
                await document.fonts.ready;
                await Promise.all(Array.from(document.images, img => img.decode()));
            }""")
            overflow = await page.locator(".page").evaluate_all("els => els.map((el, i) => ({page: i + 1, bottom: el.querySelector('main').getBoundingClientRect().bottom, footer: el.querySelector('footer').getBoundingClientRect().top})).filter(p => p.bottom > p.footer - 12)")
            if overflow:
                raise RuntimeError(f"Content overlaps footer: {overflow}")
            await page.pdf(path=str(work / "portfolio-fatima.pdf"), format="A4", print_background=True, prefer_css_page_size=True)
            print(f"Created PDF: {work / 'portfolio-fatima.pdf'}")
        except Exception:
            print(await page.locator("body").aria_snapshot())
            raise
        finally:
            await browser.close()

asyncio.run(main())