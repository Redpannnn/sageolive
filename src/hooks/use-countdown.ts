"use client";

import { useEffect, useState } from "react";

export type Countdown = {
  d: number;
  h: number;
  m: number;
  s: number;
  done: boolean;
};

function diff(target: number): Countdown {
  const ms = Math.max(0, target - Date.now());
  const s = Math.floor(ms / 1000);
  return {
    d: Math.floor(s / 86400),
    h: Math.floor((s % 86400) / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
    done: ms === 0,
  };
}

/** Countdown real-time menuju tanggal acara (ISO string). */
export function useCountdown(dateISO: string): Countdown {
  const target = new Date(dateISO).getTime();
  const [t, setT] = useState<Countdown>(() => diff(target));

  useEffect(() => {
    const timer = setInterval(() => setT(diff(target)), 1000);
    return () => clearInterval(timer);
  }, [target]);

  return t;
}
