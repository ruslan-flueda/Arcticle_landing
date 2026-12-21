"""Run against the local site in a desktop development environment with Playwright."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
WIDTHS = (320, 375, 402, 768, 1024, 1280, 1460, 1502, 1920)


def test_pages(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda request: errors.append(request.url) if request.url.startswith("http") else None)
    for width in WIDTHS:
        page.set_viewport_size({"width": width, "height": 900})
        for name in ("about", "faq", "index"):
            page.goto((ROOT / f"{name}.html").as_uri())
            page.evaluate("document.fonts.ready")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width, name)
            expect(page.locator("h1")).to_be_visible()
            header = page.locator(".header")
            expect(header).to_have_css("position", "sticky")
            expect(header).to_have_css("background-color", "rgb(255, 255, 255)")
            page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
            assert abs(header.bounding_box()["y"]) < 1, (width, name)
            page.evaluate("window.scrollTo(0, 0)")
            for image in page.locator("img:visible").all():
                image.scroll_into_view_if_needed()
                image.evaluate("img => img.decode()")
                assert image.evaluate("img => img.naturalWidth > 0 && img.clientWidth > 0")
            if name == "faq":
                expect(page.locator('.faq__answer[aria-hidden="false"]')).to_have_count(6 if width <= 700 else 0)
                expect(page.locator(".faq h1")).to_have_css("font-weight", "500")
                if width <= 700:
                    expect(page.locator(".faq h2").first).to_have_css("font-size", "24px")
                    expect(page.locator(".faq section").nth(1)).to_have_css("margin-top", "36px")
                    expect(page.locator(".faq section").first).to_have_css("border-top-width", "0px")
            elif name == "about":
                for heading in page.locator(".about h1, .about h2").all():
                    expect(heading).to_have_css("font-size", "24px" if width <= 700 else "42px")
                    expect(heading).to_have_css("font-weight", "500")
                if width > 700:
                    logo = page.locator(".about__logo")
                    expect(logo).to_have_css("position", "sticky")
                    expect(logo).to_have_css("filter", "brightness(0)")
                    assert float(logo.evaluate("el => parseFloat(getComputedStyle(el).top)")) >= header.bounding_box()["height"]
                expect(page.locator(".brand")).to_have_css("width", "24px" if width <= 700 else "22px")
            else:
                expect(page.locator(".hero__last")).to_have_css("font-weight", "600")
                assert page.locator(".problems h2 span").evaluate(
                    "el => getComputedStyle(el, '::before').transform === 'none'"
                )
                if width <= 700:
                    expect(page.locator(".hero")).to_have_css("background-color", "rgba(0, 0, 0, 0)")
                    expect(page.locator(".player__play")).to_be_hidden()
                    expect(page.locator("video")).to_have_css("pointer-events", "none")
                    assert page.locator(".hero__art").bounding_box()["width"] > width * 0.9
                expect(page.locator(".hero .button")).to_have_css("font-size", "16px")
                expect(page.locator(".hero .button")).to_have_css("font-weight", "600")
                for target in [".quote", ".problems h2", ".demo h2", "#access-heading"]:
                    expect(page.locator(target).first).to_have_css("font-weight", "500")
        print(width, "OK")
    assert not errors, errors


def test_controls(page):
    page.goto((ROOT / "index.html").as_uri())
    page.locator(".hero .button").click()
    expect(page).to_have_url((ROOT / "index.html").as_uri() + "#early-access")
    signup = page.locator(".signup")
    submit = signup.locator("button")
    submit.click()
    expect(signup.locator(".error")).to_be_visible()
    signup.locator("input").fill("demo@example.org")
    submit.click()
    expect(page.locator("dialog input")).to_have_value("demo@example.org")
    page.keyboard.press("Escape")
    expect(submit).to_be_focused()
    submit.click()
    page.locator("dialog form button").click()
    expect(page.locator("dialog h2")).to_have_text("Вы в списке")
    page.get_by_text("Понятно", exact=True).click()
    expect(page.locator("dialog")).to_be_hidden()
    player = page.locator("[data-player] button")
    video = page.locator("video")
    video.scroll_into_view_if_needed()
    player.click()
    expect(player).to_be_hidden()
    video.click()
    expect(video).to_have_js_property("paused", False)
    page.locator(".header__nav a").first.click()
    question = page.locator(".faq h2 button").first
    question.focus()
    page.keyboard.press("Enter")
    expect(question).to_have_attribute("aria-expanded", "true")
    expect(page.locator(".faq section p").first).to_be_visible()
    page.set_viewport_size({"width": 402, "height": 874})
    expect(page.locator('.faq__answer[aria-hidden="false"]')).to_have_count(6)
    page.set_viewport_size({"width": 1502, "height": 874})
    expect(page.locator(".faq section p").first).to_be_visible()


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome")
        page = browser.new_page(reduced_motion="reduce")
        test_pages(page)
        test_controls(page)
        browser.close()
        print("Interaction checks passed")
