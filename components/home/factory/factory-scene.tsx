"use client"

import { useEffect, useRef, useState } from "react"
import { createFactory, type FactoryHandle, type FactoryLabels } from "./engine"
import "./factory.css"

export type { FactoryLabels }

export type FactorySceneProps = {
  labels: FactoryLabels
  className?: string
  /** Se llama una vez renderizado el primer frame completo. */
  onReady?: () => void
  /** Renderiza un único frame representativo y no anima (poster / reduced motion). */
  still?: boolean
  /** Se llama si la escena deja de poder dibujarse (contexto perdido, shader rechazado). */
  onFail?: () => void
}

export function FactoryScene({ labels, className, onReady, onFail, still = false }: FactorySceneProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const hostRef = useRef<HTMLDivElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)
  const handleRef = useRef<FactoryHandle | null>(null)
  const onReadyRef = useRef(onReady)
  const labelsRef = useRef(labels)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [paused, setPaused] = useState(false)

  onReadyRef.current = onReady
  const onFailRef = useRef(onFail)
  onFailRef.current = onFail
  labelsRef.current = labels
  const labelsKey = JSON.stringify(labels)

  useEffect(() => {
    const root = rootRef.current
    const host = hostRef.current
    const overlay = overlayRef.current
    if (!root || !host || !overlay) return
    let reduce = false
    try {
      reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    } catch {
      reduce = false
    }
    let handle: FactoryHandle | null = null
    try {
      handle = createFactory({
        root,
        host,
        overlay,
        labels: labelsRef.current,
        still,
        paused: reduce,
        onFirstFrame: () => {
          setReady(true)
          onReadyRef.current?.()
        },
        onContextLost: () => {
          setFailed(true)
          onFailRef.current?.()
        },
      })
    } catch {
      handle = null
    }
    if (!handle) {
      // Sin WebGL: no se muestra nada y no se llama onReady (queda el poster).
      setFailed(true)
      return
    }
    handleRef.current = handle
    setPaused(reduce)
    return () => {
      handle?.dispose()
      handleRef.current = null
      setReady(false)
    }
  }, [labelsKey, still])

  if (failed) return null

  const toggle = () => {
    const next = !paused
    setPaused(next)
    handleRef.current?.setPaused(next)
  }

  return (
    <div
      ref={rootRef}
      className={className ? `fx-factory-root ${className}` : "fx-factory-root"}
      data-ready={ready ? "true" : "false"}
    >
      <div ref={hostRef} className="fx-factory-host" aria-hidden="true" />
      <div ref={overlayRef} className="fx-factory-overlay" aria-hidden="true" />
      {!still && (
        <button
          type="button"
          className="fx-factory-pause"
          aria-label={paused ? labels.play : labels.pause}
          aria-pressed={paused}
          onClick={toggle}
        >
          <span className="fx-factory-pause-face" aria-hidden="true">
            {paused ? (
              <svg viewBox="0 0 12 12" focusable="false">
                <path d="M3 1.5v9l7.5-4.5z" />
              </svg>
            ) : (
              <svg viewBox="0 0 12 12" focusable="false">
                <path d="M2.5 1.5h2.5v9H2.5zM7 1.5h2.5v9H7z" />
              </svg>
            )}
          </span>
        </button>
      )}
    </div>
  )
}

export default FactoryScene
