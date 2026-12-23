"use server"
import clientPromise from "./mongodb";
import { ObjectId } from "mongodb";
import { revalidatePath } from 'next/cache'
import { auth } from "@clerk/nextjs/server";

export default async function deleteCobble(id: string) {

  const { userId } = await auth();
  if (!userId) {
    throw new Error("Not authenticated");
  }

  try {
    const client = await clientPromise;
    const db = client.db("cobble");

    const cobble = await db.collection("cobbles").deleteOne({
      _id: new ObjectId(id),
      $or: [{ userId }, { userId: { $exists: false } }],
    });

    revalidatePath('/cairn')

    return cobble;
  } catch (e) {
    console.error(e);
    throw new Error(e as string);
  }
};