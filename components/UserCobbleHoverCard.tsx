"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CobbleServer } from "./SandEditorLoaded";
import deleteCobble from "@lib/deleteCobble";
import { renameCobble, setCobblePublic } from "@lib/updateCobble";
import { Input } from "@components/ui";
import AlertMessage from "./AlertMessage";

const errorMessage = (e: unknown, fallback: string) =>
  e instanceof Error ? e.message : fallback;

type UserCobbleHoverCardProps = {
  cobble: CobbleServer;
  /**
   * Extensibility slot — rendered last inside the overlay action row, after
   * the built-in OPEN / DELETE / RENAME / MAKE PUBLIC controls (step 10's
   * ADD TO LIST can use it). Prop contract unchanged: { cobble, actions?, onDeleted? }.
   */
  actions?: ReactNode;
  /** Invoked after deleteCobble resolves successfully (before router.refresh()). */
  onDeleted?: () => void;
};

/**
 * Gallery-style hover overlay for /user/collection cards (mirrors CobbleList).
 * Pure CSS visibility: opacity-0 by default, revealed via group-hover (mouse)
 * or focus-within (keyboard). Two-click inline DELETE confirm — no modals.
 * Built-in RENAME (inline input) and MAKE PUBLIC (checkbox) mirror the
 * management UI's behavior; the management section below stays reachable.
 */
export default function UserCobbleHoverCard({ cobble, actions, onDeleted }: UserCobbleHoverCardProps) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [titleDraft, setTitleDraft] = useState(cobble.title);
  const [savingTitle, setSavingTitle] = useState(false);
  const [updatingPublic, setUpdatingPublic] = useState(false);
  const [error, setError] = useState('');

  // Keep the inline rename input in sync when refreshed cobble data lands.
  useEffect(() => {
    setTitleDraft(cobble.title);
  }, [cobble.title]);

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

  const handleRename = async () => {
    setError('');
    setSavingTitle(true);
    try {
      await renameCobble(cobble._id, titleDraft);
      router.refresh();
    } catch (e) {
      setError(errorMessage(e, 'Failed to rename cobble'));
    } finally {
      setSavingTitle(false);
    }
  };

  const handleTogglePublic = async (checked: boolean) => {
    setError('');
    setUpdatingPublic(true);
    try {
      await setCobblePublic(cobble._id, checked);
      router.refresh();
    } catch (e) {
      setError(errorMessage(e, 'Failed to update public status'));
    } finally {
      setUpdatingPublic(false);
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
        <label className="flex items-center gap-2 text-sm font-medium text-white">
          <span className="sr-only">{`Rename ${cobble.title}`}</span>
          <Input
            placeholder="New title"
            value={titleDraft}
            onChange={setTitleDraft}
          />
        </label>
        <button
          type="button"
          aria-label={`Save new title for ${cobble.title}`}
          disabled={savingTitle || titleDraft.trim() === '' || titleDraft === cobble.title}
          onClick={handleRename}
          className="rounded-lg border border-white/30 bg-white/10 px-3 py-1 text-sm font-medium text-white hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          {savingTitle ? "Saving…" : "SAVE"}
        </button>
        <label className="flex items-center gap-2 text-sm font-medium text-white">
          <input
            type="checkbox"
            aria-label={`Make ${cobble.title} public`}
            className="h-4 w-4 accent-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            checked={!!cobble.isPublic}
            disabled={updatingPublic}
            onChange={(e) => handleTogglePublic(e.target.checked)}
          />
          {updatingPublic ? "Updating…" : "Public"}
        </label>
        {actions}
      </div>
      {!!error && <AlertMessage type="error" message={error} />}
    </div>
  );
}