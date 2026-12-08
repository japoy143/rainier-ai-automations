---
name: verify
description: Verify changes to the portfolio site — lint, type-check/build, then load the page in a real browser and check it visually. Use after any UI or code change before reporting work as done.
---

Verify the current state of the site:

1. Run `npm run lint`. Fix any errors in files you changed.
2. Run `npm run build` (runs `tsc -b` then `vite build`). Fix any type or build errors.
3. Start the dev server in the background: `npm run dev` (default http://localhost:5173; read the actual port from its output).
4. Open the page in a browser (use the built-in browser or Claude in Chrome, whichever is available) and:
   - take a screenshot of the page(s) affected by the change, at desktop width and at a mobile width (~390px);
   - check the console for errors or warnings;
   - confirm the change looks and behaves as intended (layout, spacing, text, links, hover/click states).
5. Stop the dev server.
6. Report: what passed, what you fixed, and anything that still looks wrong. If no browser tool is available, say so explicitly rather than claiming visual verification.
