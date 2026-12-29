// Puts one kit together: the PDF guide, the Figma variables, the two slide templates and a short read-me, in one zip.
import { strToU8, zipSync } from "fflate"
import { figmaMode } from "./figma"
import { guideDate } from "./guide"
import type { BrandKit } from "./kit"
import { slidesFile } from "./slides"

/** "Café & Söhne" becomes "cafe-sohne". */
export function kitSlug(brand: string): string {
  return brand.normalize("NFD").replace(/\p{Mn}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "brand"
}

export function readMe(kit: BrandKit, made: Date): string {
  const slug = kitSlug(kit.brand)
  return `${kit.brand} color kit
Made on ${guideDate(made)} by Accessibility.build

WHAT IS INSIDE

${slug}-color-guide.pdf
  Start here. It shows which color pairs are safe for text, buttons, forms and charts, in light and dark mode.

slides/${slug}-light.pptx and slides/${slug}-dark.pptx
  Slide templates with your safe colors built in. Open them in PowerPoint, Keynote or Google Slides.

figma/Light.json and figma/Dark.json
  Your colors as Figma variables, one file for each mode.

HOW TO ADD THE COLORS TO FIGMA

1. In your Figma file, click Variables in the bar on the left.
2. Create a new collection.
3. Drag Light.json and Dark.json into the Variables view together. Each file becomes a mode.

Figma offers this import on its paid plans. On a free plan, copy the color codes from the guide.

HOW TO USE THE SLIDES IN GOOGLE SLIDES

1. Upload the .pptx file to Google Drive.
2. Right-click it and choose Open with, then Google Slides.

CHANGED A COLOR?

Sign in at https://accessibility.build/account/brand-kit, change it in your kit and download a new copy.

The kit measures color contrast. Using it does not make a website or document accessible by itself, and it is not a
certificate or legal advice.
`.replace(/\n/g, "\r\n")
}

export function kitFiles(kit: BrandKit, pdf: Uint8Array, made: Date): Record<string, Uint8Array> {
  const slug = kitSlug(kit.brand)
  const json = (mode: "light" | "dark") => strToU8(JSON.stringify(figmaMode(kit, mode), null, 2))
  return {
    "Read me first.txt": strToU8(`\ufeff${readMe(kit, made)}`),
    [`${slug}-color-guide.pdf`]: pdf,
    [`slides/${slug}-light.pptx`]: slidesFile(kit, "light", made),
    [`slides/${slug}-dark.pptx`]: slidesFile(kit, "dark", made),
    "figma/Light.json": json("light"),
    "figma/Dark.json": json("dark"),
  }
}

export function kitZip(kit: BrandKit, pdf: Uint8Array, made: Date): Uint8Array {
  const folder = `${kitSlug(kit.brand)}-color-kit`
  return zipSync(Object.fromEntries(Object.entries(kitFiles(kit, pdf, made)).map(([name, data]) => [`${folder}/${name}`, data])), { level: 6, mtime: made })
}
