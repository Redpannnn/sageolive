"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Invitation from "./Invitation";
import GuestManager from "./GuestManager";

/**
 * Router root:
 *   /           → undangan
 *   /?manage    → guest manager
 */
function WeddingRootInner() {
  const params = useSearchParams();
  if (params.get("manage") !== null) {
    return <GuestManager />;
  }
  return <Invitation />;
}

/** Default export — dibungkus Suspense karena pakai useSearchParams. */
export default function WeddingRoot() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-svh items-center justify-center bg-[#fdf0f1]">
          <p className="animate-pulse font-script text-3xl text-[#9d5c63]">
            Maestro &amp; Farida
          </p>
        </div>
      }
    >
      <WeddingRootInner />
    </Suspense>
  );
}
