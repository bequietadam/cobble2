"use client";

import Link from "next/link";
import { useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CobbleServer } from "./SandEditorLoaded";
import deleteCobble from "@lib/deleteCobble";

type UserCobbleHoverCardProps = {
  cobble: CobbleServer;
  /**
   * Extensibility slot — rendered after the DELETE button inside the overlay
   * action row. Steps 9–10 pass RENAME / MAKE PUBLIC / ADD TO LIST actions
   * here; the overlay structure itself does not change.
   */
  actions?: ReactNode;
  /** Invoked after deleteCobble resolves successfully (before router.refresh()). */
  onDeleted?: () => void;
};

/**
 * Gallery-style hover overlay for /user/collection cards (mirrors CobbleList).
 * Pure CSS visibility: opacity-0 by default, revealed via group-hover (mouse)
 * or focus-within (keyboard). Two-click inline DELETE confirm — no modals.
 */
export default function UserCobbleHoverCard({ cobble, actions, onDeleted }: UserCobbleHoverCardProps) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    setDeleting(true);
    try {
      await deleteCobble(cobble._id);
      onDeleted?.();
      router.refresh();
    } catch {
      setDeleting(false);
      setConfirming(false);
    }
  };

  return (
    <div className="absolute inset-0 z-10 flex flex-col justify-end gap-2 bg-[#000000b3] p-3 opacity-0 transition-opacity duration-200 pointer-events-none group-hover:opacity-100 focus-within:opacity-100 group-hover:pointer-events-auto focus-within:pointer-events-auto">
      <h4 className="truncate min-w-0 text-sm font-semibold text-white" title={cobble.title}>
        {cobble.title}
      </h4>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={`Cobble actions for ${cobble.title}`}>
        <Link
          href={"/editor/" + cobble._id}
          aria-label={`Open ${cobble.title} in the editor`}
          className="rounded-lg border border-white/30 bg-white/10 px-3 py-1 text-sm font-medium text-white hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          OPEN
        </Link>
        <button
          type="button"
          aria-label={confirming ? `Confirm deletion of ${cobble.title}` : `Delete ${cobble.title}`}
          disabled={deleting}
          onClick={handleDelete}
          className={
            "rounded-lg border px-3 py-1 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f87171] " +
            (confirming
              ? "border-[#f87171] bg-[#f87171]/25 text-[#f87171]"
              : "border-[#f87171]/60 text-[#f87171] hover:bg-[#f87171]/15")
          }
        >
          {deleting ? "Deleting…" : confirming ? "Confirm?" : "DELETE"}
        </button>
        {actions}
      </div>
    </div>
  );
}