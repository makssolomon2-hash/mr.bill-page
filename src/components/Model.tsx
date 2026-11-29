"use client";

import { useEffect, useRef, useState } from "react";
import PrismScene from "@/components/PrismScene";
import LargePrismScene from "@/components/LargePrismScene";

export default function Model() {
  const [large, setLarge] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const switchRef = useRef<HTMLButtonElement>(null);
  const switched = useRef(false);

  useEffect(() => {
    if (switched.current) switchRef.current?.focus();
  }, [large]);

  const sceneSwitch = process.env.NODE_ENV === "development" ? (
    <button
      ref={switchRef}
      type="button"
      aria-label="Switch scene"
      aria-pressed={large}
      title={large ? "Switch to the original scene" : "Switch to the bold scene"}
      onClick={() => {
        switched.current = true;
        setLarge((current) => !current);
      }}
    >
      Scene: {large ? "bold" : "original"}
    </button>
  ) : null;

  const controls = { sceneSwitch, controlsOpen, setControlsOpen, soundEnabled, setSoundEnabled };
  return large
    ? <LargePrismScene {...controls} />
    : <PrismScene {...controls} />;
}
