/**
 * The text spacing bookmarklet. One source, used three ways: shown on the page, copied, and turned
 * into the javascript: URL the reader drags to their bookmarks bar, so all three can never drift.
 *
 * It toggles WCAG 1.4.12's four values, exactly as a reader's override applies them, on the page,
 * every open shadow root and every same-origin iframe. It uses constructable stylesheets, which a
 * site's Content-Security-Policy style-src rule does not block, and falls back to a style element in
 * old browsers. Block comments only: the source runs as a single URL.
 */
export const BOOKMARKLET_SOURCE = `(() => {
  /* WCAG 1.4.12: line height 1.5, letters 0.12em, words 0.16em, 2em after paragraphs. */
  const css = "*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}";
  const on = !window.__textSpacingOn;
  window.__textSpacingOn = on;

  /* The page, plus every open shadow root and same-origin iframe inside it. */
  const roots = [];
  const collect = (root) => {
    roots.push(root);
    root.querySelectorAll("*").forEach((el) => {
      if (el.shadowRoot) collect(el.shadowRoot);
      if (el.tagName === "IFRAME") {
        try { if (el.contentDocument) collect(el.contentDocument); } catch (e) { /* other origin */ }
      }
    });
  };
  collect(document);

  for (const root of roots) {
    const win = (root.ownerDocument || root).defaultView || window;
    if ("adoptedStyleSheets" in root) {
      let sheet = root.__textSpacingSheet;
      if (!sheet) {
        sheet = new win.CSSStyleSheet();
        sheet.replaceSync(css);
        root.__textSpacingSheet = sheet;
      }
      const others = [...root.adoptedStyleSheets].filter((s) => s !== sheet);
      root.adoptedStyleSheets = on ? [...others, sheet] : others;
    } else {
      /* Older browsers: a style element. */
      const host = root.head || root;
      const old = host.querySelector("style[data-text-spacing]");
      if (old) old.remove();
      if (on) {
        const style = (root.ownerDocument || root).createElement("style");
        style.setAttribute("data-text-spacing", "");
        style.textContent = css;
        host.appendChild(style);
      }
    }
  }
})();`

/** The javascript: URL for the bookmark. */
export const BOOKMARKLET_HREF = `javascript:${encodeURIComponent(BOOKMARKLET_SOURCE)}`
