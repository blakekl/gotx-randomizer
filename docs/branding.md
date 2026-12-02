# Branding assets

The navbar uses the white RH SVG at https://retrohandhelds.gg/wp-content/uploads/2023/08/rh_logo_white.svg, with CSS providing light-mode contrast.

The locally hosted favicon is derived from that same SVG's paths, not from RH's CDN favicon artwork:

- `public/favicon.svg`: white logo, centered at 80% of the square canvas, with a solid `#272c78` background. The purple was sampled from RH's live favicon; only the color was reused.
- `public/favicon-32x32.png`: 32px browser fallback rendered from our SVG.
- `public/apple-touch-icon.png`: 180px Apple touch icon rendered from our SVG.

To regenerate PNGs, load the local SVG as an image in a same-origin browser page, draw it onto square 32px and 180px HTML canvases, then export each canvas as PNG. Keep the SVG as the editable source; do not replace these assets with downloaded CDN icons.
