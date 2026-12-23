import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import UserCobbleList from '@components/UserCobbleList';
import { CobbleServer } from '@components/SandEditorLoaded';
import { getUserCobbles, getUserLists } from '@lib/getUserCobbles';



export default async function UserCollection() {
  const { userId } = await auth();

  if (!userId) {
    redirect('/sign-in');
  }

  const cobblesRaw: unknown[] = await getUserCobbles(userId);

  const cobbles: CobbleServer[] = JSON.parse(JSON.stringify(cobblesRaw));

  if (!cobbles.length) {
    return (
      <p>no cobbles in your collection yet...</p>
    );
  }

  const listsRaw: unknown[] = await getUserLists(userId);

  const listsDocs: { name: string }[] = JSON.parse(JSON.stringify(listsRaw));
  const lists: string[] = listsDocs.map((doc) => doc.name);

  return (
    <UserCobbleList cobbles={cobbles} lists={lists} />
  );


}