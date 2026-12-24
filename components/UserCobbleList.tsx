"use client"
import { useState } from 'react';
import { motion, Variants } from 'motion/react';
import { Button, Card, Input } from '@components/ui';
import { CobbleServer } from './SandEditorLoaded';
import AlertMessage from './AlertMessage';
import SandPreview from './SandPreview';
import UserCobbleHoverCard from './UserCobbleHoverCard';
import { renameCobble, setCobblePublic } from '@lib/updateCobble';
import deleteCobble from '@lib/deleteCobble';
import { addCobbleToList, removeCobbleFromList } from '@lib/userLists';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

type UserCobbleListProps = {
  cobbles: CobbleServer[];
  lists: string[];
}

export default function UserCobbleList({ cobbles, lists }: UserCobbleListProps) {
  const containerVariants: Variants = {
    init: {
      opacity: 0,
    },
    anim: {
      opacity: 1,
      transition: {
        ease: 'easeOut',
        duration: 0.6,
      }
    }
  }


  return (
    <>
      {cobbles.length === 0 && (
        <div className="p-4 flex-1 min-h-0 w-full flex items-center justify-center">
          <div className="rounded-[24px] bg-white/5 border border-white/10 px-6 py-5 text-center text-sm text-white/80">
            <p className="font-semibold text-white">No cobbles yet</p>
            <p className="mt-1">
              Create one in the{' '}
              <Link
                href="/editor"
                className="font-medium text-white underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                editor
              </Link>
              .
            </p>
          </div>
        </div>
      )}
      {cobbles.length > 0 && (
        <motion.div
          variants={containerVariants}
          initial="init"
          animate="anim"
          className="p-4 flex-1 min-h-0 w-full overflow-auto grid gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
        >
          {cobbles.map((cobble) => {

            return (
              <CobbleManageCard
                key={cobble._id}
                cobble={cobble}
                lists={lists}
              />
            )
          })}
        </motion.div>
      )}
    </>
  )
}

const errorMessage = (e: unknown, fallback: string) =>
  e instanceof Error ? e.message : fallback;

function CobbleManageCard({ cobble, lists }: { cobble: CobbleServer; lists: string[] }) {
  const router = useRouter();
  const [title, setTitle] = useState(cobble.title);
  const [selectedList, setSelectedList] = useState('');
  const [newListName, setNewListName] = useState('');
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleRename = async () => {
    setError('');
    try {
      await renameCobble(cobble._id, title);
    } catch (e) {
      setError(errorMessage(e, 'Failed to rename cobble'));
    }
  };

  const handleTogglePublic = async (checked: boolean) => {
    setError('');
    try {
      await setCobblePublic(cobble._id, checked);
    } catch (e) {
      setError(errorMessage(e, 'Failed to update public status'));
    }
  };

  const handleDelete = async () => {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    setDeleting(true);
    try {
      await deleteCobble(cobble._id);
      router.refresh();
    } catch (e) {
      setError(errorMessage(e, 'Failed to delete cobble'));
    } finally {
      setDeleting(false);
      setConfirming(false);
    }
  };

  const handleAddToList = async (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setError('');
    try {
      await addCobbleToList(cobble._id, trimmed);
      setSelectedList('');
      setNewListName('');
    } catch (e) {
      setError(errorMessage(e, 'Failed to add cobble to list'));
    }
  };

  const handleRemoveFromList = async (name: string) => {
    setError('');
    try {
      await removeCobbleFromList(cobble._id, name);
    } catch (e) {
      setError(errorMessage(e, 'Failed to remove cobble from list'));
    }
  };

  return (
    <Card className="relative group w-full rounded-[24px] bg-white/5 border border-white/10 overflow-hidden flex flex-col text-sm text-white/80">

      <div className="relative w-full">
        <SandPreview cobble={cobble} />
        <UserCobbleHoverCard
          cobble={cobble}
        />
      </div>

      <div className="p-4 flex flex-col gap-3">
        <Input
          placeholder="Cobble title"
          value={title}
          onChange={setTitle}
        />
        <Button
          color="primary"
          disabled={title.trim() === '' || title === cobble.title}
          onClick={handleRename}
        >
          Save title
        </Button>

        <div className="flex items-center justify-between gap-2">
          <Button
            color="danger"
            aria-label={confirming ? `Confirm deletion of ${cobble.title}` : `Delete ${cobble.title}`}
            disabled={deleting}
            onClick={handleDelete}
          >
            {deleting ? 'Deleting…' : confirming ? 'Confirm?' : 'Delete'}
          </Button>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="h-4 w-4 accent-white"
              checked={!!cobble.isPublic}
              onChange={(e) => handleTogglePublic(e.target.checked)}
            />
            Public
          </label>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-white/50">Lists</span>

          <div className="flex gap-2">
            <select
              className="flex-1 rounded-lg bg-black/30 border border-white/10 px-2 py-1"
              value={selectedList}
              onChange={(e) => setSelectedList(e.target.value)}
            >
              <option value="">Select a list…</option>
              {lists.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
            <Button
              disabled={selectedList === ''}
              onClick={() => handleAddToList(selectedList)}
            >
              Add
            </Button>
          </div>

          <div className="flex gap-2">
            <div className="flex-1">
              <Input
                placeholder="New list name"
                value={newListName}
                onChange={setNewListName}
              />
            </div>
            <Button
              disabled={newListName.trim() === ''}
              onClick={() => handleAddToList(newListName)}
            >
              Create &amp; add
            </Button>
          </div>
        </div>

        {(cobble.lists ?? []).length > 0 && (
          <div className="flex flex-wrap gap-2">
            {(cobble.lists ?? []).map((name) => (
              <Button
                key={name}
                color="danger"
                onClick={() => handleRemoveFromList(name)}
              >
                {name} ×
              </Button>
            ))}
          </div>
        )}

        {!!error && <AlertMessage type="error" message={error} />}
      </div>

    </Card>
  );
}
