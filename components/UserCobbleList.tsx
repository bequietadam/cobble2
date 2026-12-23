"use client"
import { useState } from 'react';
import { motion, Variants } from 'motion/react';
import { Button, Card, Input } from '@components/ui';
import { CobbleServer } from './SandEditorLoaded';
import AlertMessage from './AlertMessage';
import SandPreview from './SandPreview';
import UserCobbleHoverCard from './UserCobbleHoverCard';
import { renameCobble, setCobblePublic } from '@lib/updateCobble';
import { addCobbleToList, removeCobbleFromList } from '@lib/userLists';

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
  const [title, setTitle] = useState(cobble.title);
  const [selectedList, setSelectedList] = useState('');
  const [newListName, setNewListName] = useState('');
  const [error, setError] = useState('');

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
    <Card className="relative group w-full rounded-2xl bg-white/5 border border-white/10 overflow-hidden flex flex-col text-sm text-white/80">

      <div className="relative w-full">
        <SandPreview cobble={cobble} />
        <UserCobbleHoverCard cobble={cobble} />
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

        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            className="h-4 w-4 accent-white"
            checked={!!cobble.isPublic}
            onChange={(e) => handleTogglePublic(e.target.checked)}
          />
          Public
        </label>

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