"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { MoveHorizontal, Pause, Play, RotateCcw, RotateCw } from "lucide-react";
import Image from "@/components/storefront/SanityImage";
import type { JortsScene } from "./jorts-scene";

interface Props {
  source: string;
  backSource?: string;
  alt: string;
  motion: boolean;
  reduced: boolean;
  onToggleMotion: () => void;
  controller: RefObject<JortsScene | null>;
}

export function FloatingJorts({
  source,
  backSource,
  alt,
  motion,
  reduced,
  onToggleMotion,
  controller,
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const settings = useRef({ motion, reduced });
  const [state, setState] = useState("loading");

  useEffect(() => {
    settings.current = { motion, reduced };
    controller.current?.setMotion(motion, reduced);
  }, [motion, reduced, controller]);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let cancelled = false;
    let scene: JortsScene | null = null;
    import("./jorts-scene")
      .then(({ createJortsScene }) => {
        if (cancelled) return;
        try {
          scene = createJortsScene({
            host: element,
            source,
            backSource,
            ...settings.current,
            onReady: () => {
              if (!cancelled) setState("ready");
            },
            onFailure: () => {
              if (!cancelled) setState("fallback");
            },
          });
          controller.current = scene;
        } catch {
          setState("fallback");
        }
      })
      .catch(() => {
        if (!cancelled) setState("fallback");
      });
    return () => {
      cancelled = true;
      scene?.dispose();
      if (controller.current === scene) controller.current = null;
    };
  }, [source, backSource, controller]);

  return (
    <div className="sf-jorts" data-scene-state={state}>
      <div className="sf-jorts-photo" aria-hidden={state === "ready"}>
        <Image
          src={source}
          alt={alt}
          fill
          priority
          sizes="(max-width: 767px) 100vw, 58vw"
          quality={85}
          draggable={false}
        />
      </div>
      <div
        ref={host}
        className="sf-jorts-canvas"
        tabIndex={state === "ready" ? 0 : -1}
        role="slider"
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={0}
        aria-valuetext="Rotation: 0 degrees"
        aria-disabled={state !== "ready"}
        aria-label={`${alt}. Drag sideways or use the left and right arrow keys to turn. Press Home to reset.`}
        onKeyDown={(event) => {
          if (["ArrowLeft", "ArrowRight", "Home"].includes(event.key))
            event.preventDefault();
          if (event.key === "ArrowLeft") controller.current?.turn(-Math.PI / 8);
          if (event.key === "ArrowRight") controller.current?.turn(Math.PI / 8);
          if (event.key === "Home") controller.current?.reset();
        }}
      />
      {state === "ready" && (
        <div className="sf-jorts-ui">
          <p className="sf-jorts-hint">
            <MoveHorizontal aria-hidden="true" size={16} /> Drag to turn. Make
            it yours.
          </p>
          <div className="sf-jorts-controls" aria-label="Jorts motion controls">
            <button
              type="button"
              className="sf-icon-button"
              aria-label="Turn jorts left"
              onClick={() => controller.current?.turn((-Math.PI * 2) / 3)}
            >
              <RotateCcw aria-hidden="true" />
            </button>
            <button
              type="button"
              className="sf-jorts-motion"
              onClick={onToggleMotion}
              aria-pressed={!motion}
            >
              {motion ? (
                <Pause size={14} aria-hidden="true" />
              ) : (
                <Play size={14} aria-hidden="true" />
              )}
              {motion ? "Pause motion" : "Play motion"}
            </button>
            <button
              type="button"
              className="sf-icon-button"
              aria-label="Turn jorts right"
              onClick={() => controller.current?.turn()}
            >
              <RotateCw aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
