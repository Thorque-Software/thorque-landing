"use client"

import dynamic from "next/dynamic"
import { useEffect, useMemo, useState } from "react"
import { useLanguage } from "@/hooks/use-language"
import type { FactoryLabels } from "./factory/factory-scene"

// three.js never reaches the server render or the first paint: the poster is the hero's picture
// (and its LCP), and the live scene is fetched once the page is idle.
const FactoryScene = dynamic(() => import("./factory/factory-scene").then((m) => m.FactoryScene), { ssr: false })

function canRunWebGL() {
  try {
    const c = document.createElement("canvas")
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"))
  } catch {
    return false
  }
}

export function HeroStage() {
  const { t, messages } = useLanguage()
  const [mount, setMount] = useState(false)
  const [live, setLive] = useState(false)

  const labels = useMemo<FactoryLabels>(() => messages.home.scene as FactoryLabels, [messages])

  useEffect(() => {
    // reduced motion, data saver or no WebGL: the poster stays, nothing else is downloaded
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    if (reduced || saveData || !canRunWebGL()) return
    const start = () => setMount(true)
    let timer = 0
    // after the page has loaded and settled, so the scene never competes with the first paint
    const go = () => { timer = window.setTimeout(start, 400) }
    if (document.readyState === "complete") go()
    else window.addEventListener("load", go, { once: true })
    return () => {
      window.removeEventListener("load", go)
      window.clearTimeout(timer)
    }
  }, [])

  return (
    <div className="hero__stage" data-live={live ? "" : undefined}>
      {/* the poster is the scene's own frame at the instant the live loop starts (t = 13 s),
          captured on a transparent ground: one framing for a phone, one for wider screens */}
      <picture className="factory__poster">
        <source media="(max-width: 639px)" srcSet="/assets/factory-poster-mobile.webp" width={672} height={712} />
        <source srcSet="/assets/factory-poster-1275.webp 1275w, /assets/factory-poster.webp 2550w" sizes="(min-width: 1440px) 1280px, calc(100vw - 160px)" width={2550} height={962} />
        <img src="/assets/factory-poster-1275.webp" alt={t("home.hero.poster_alt")} width={2550} height={962} fetchPriority="high" decoding="async" />
      </picture>
      {mount && (
        <div className="factory__live" data-scene>
          <FactoryScene labels={labels} onReady={() => setLive(true)} onFail={() => setLive(false)} />
        </div>
      )}
    </div>
  )
}
