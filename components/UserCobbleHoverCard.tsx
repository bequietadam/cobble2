"use client";

import Link from "next/link";
import { Chip } from "@components/ui";
import type { CobbleServer } from "./SandEditorLoaded";

type UserCobbleHoverCardProps = {
  cobble: CobbleServer;
};

/**
 * Gallery-style badge overlay for /user/collection cards.
 * Pill (24px radius) with the same gradient as the header, backdrop blur,
 * slightly translucent at rest (opacity 0 is the default — hidden until the
 * preview is hovered or the card is focused); slides in from the bottom 50%
 * (translate-y-[50%] → 0). Contains the name + preset + an OPEN button only —
 * NOT a whole-badge link. Management actions (DELETE/RENAME/PUBLIC/ADD TO LIST)
 * live in the management section below the preview instead.
 */
export default function UserCobbleHoverCard({ cobble }: UserCobbleHoverCardProps) {
  return (
    <div className="pointer-events-none absolute inset-x-1.5 bottom-1.5 z-10 rounded-[24px] border border-white/10 bg-linear-to-r from-blue-700/50 to-blue-950/20 backdrop-blur-md p-2 opacity-0 translate-y-[50%] transition-all duration-200 group-hover:pointer-events-auto group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-focus-within:translate-y-0">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <h4
            className="truncate min-w-0 text-sm font-semibold text-white"
            title={cobble.title}
          >
            {cobble.title}
          </h4>
          <span className="shrink-0">
            <Chip>{cobble.preset}</Chip>
          </span>
        </div>
        <Link
          href={"/editor/" + cobble._id}
          aria-label={`Open ${cobble.title} in the editor`}
          className="shrink-0 rounded-lg border border-white/30 bg-white/10 px-3 py-1 text-sm font-medium text-white hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          OPEN
        </Link>
      </div>
    </div>
  );
}
