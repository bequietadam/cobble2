import clientPromise from "./mongodb";



export async function getUserCobbles(userId: string) {
  try {
    const client = await clientPromise;
    const db = client.db("cobble");
    const cobbles = await db.collection("cobbles").find({ userId }).limit(20).toArray();

    return (cobbles);
  } catch (e) {
    console.error(e);
    throw new Error(e as string);
  }
}

export async function getUserLists(userId: string) {
  try {
    const client = await clientPromise;
    const db = client.db("cobble");
    const lists = await db.collection("lists").find({ userId }).toArray();

    return (lists);
  } catch (e) {
    console.error(e);
    throw new Error(e as string);
  }
}