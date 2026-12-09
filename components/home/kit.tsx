"use client"

import { useEffect } from "react"

// The Taste kit lives in public/assets as plain files (never bundled, never edited).
// Order matters: the system, then cards, motion, grounds, layout, icons, and the page's own CSS last.
const STYLES = [
  "/assets/system.css",
  "/assets/ui/cards.css",
  "/assets/motion/motion.css",
  "/assets/backgrounds/backgrounds.css",
  "/assets/layout/layout.css",
  "/assets/icons/icon.css",
  "/assets/ui/base.css",
  "/assets/moments/letters-assemble/moment.css",
  "/assets/moments/iris-opens/moment.css",
  "/assets/home.css",
]

const SCRIPTS = ["/assets/system.js", "/assets/motion/motion.js", "/assets/layout/layout.js"]

export function KitStyles() {
  return (
    <>
      {STYLES.map((href) => (
        <link key={href} rel="stylesheet" href={href} precedence="kit" />
      ))}
      <link rel="modulepreload" href="/assets/moments/moments.js" />
      <link rel="modulepreload" href="/assets/moments/lib.js" />
      <link rel="modulepreload" href="/assets/moments/letters-assemble/moment.js" />
      <link rel="modulepreload" href="/assets/moments/iris-opens/moment.js" />
    </>
  )
}

declare global {
  interface Window {
    __thqKit?: boolean
  }
}

/**
 * The kit's scripts work on the finished DOM (the nav sheet, the form, the moments split headings
 * into letters). They start only once React has hydrated and the stored language has been applied,
 * so React never re-renders text the kit has already taken apart.
 */
export function useKitScripts(locale: string) {
  useEffect(() => {
    const stored = window.localStorage.getItem("thorque-locale")
    const wanted = stored === "en" ? "en" : "es"
    if (locale !== wanted || window.__thqKit) return
    window.__thqKit = true
    for (const src of SCRIPTS) {
      const s = document.createElement("script")
      s.type = "module"
      s.src = src
      document.body.appendChild(s)
    }
  }, [locale])
}
