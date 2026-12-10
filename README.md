# Savaro Marketing website

Static site for savaromarketing.com, built from the Savaro Marketing design system (colours, Anek Latin + Jersey 10, lotus logo, pentomino figures, Score / DotTrail / Tag).

## Pages
- `index.html`: the single landing page (Home, Services, How we test, Case studies, Play, Testimonials, About, Contact).
- `hospitality.html`: hospitality consultancy and branding case studies.
- `thanks.html`, `404.html`.

## Editing
Edit the templates in `src/` (shared header and footer in `src/partials/`), then run:

    python3 tools/build.py

This writes the finished pages to the repository root. Commit both.

- **Testimonials:** fill the three quotes in `src/index.html` and remove `hidden` from `<section id="testimonials">`. The nav link appears by itself.
- **Team names:** `src/index.html`, the `.team` block.
- **Founder photo:** replace the `.photo-slot` in `src/index.html` with an `<img>`.
- **WhatsApp number:** `WA_NUMBER` in `tools/build.py`.

## Motion
Brand rule: pieces move in whole blocks, `steps()` timing, 80ms a block, no fades or easing. Everything stays still under `prefers-reduced-motion`.

## Hosting
Netlify, publish directory is the repository root (`netlify.toml`). The contact form uses Netlify Forms; set the notification email under Site configuration → Forms → Form notifications.
