"use client";

import { useEffect, useRef } from "react";
import { startBattle } from "@/components/christmas/battle";
import { useBattleOff } from "@/components/christmas/battleSetting";

/** The December battle over the page; clicks pass through it, and the header switch turns it off. */
export default function ChristmasBattle() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const off = useBattleOff();

  useEffect(() => {
    if (off || !canvasRef.current) return;
    return startBattle(canvasRef.current);
  }, [off]);

  return off ? null : <canvas ref={canvasRef} aria-hidden="true" className="christmas-battle" />;
}
