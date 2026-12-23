"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import clientPromise from "./mongodb";
import { ObjectId } from "mongodb";

export async function renameCobble(id: string, title: string) {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Not authenticated");
  }

  try {
    const client = await clientPromise;
    const db = client.db("cobble");
    await db
      .collection("cobbles")
      .updateOne({ _id: new ObjectId(id), userId }, { $set: { title } });
  } catch (e) {
    console.error(e);
    throw new Error(e as string);
  }

  revalidatePath("/user/collection");
}

export async function setCobblePublic(id: string, isPublic: boolean) {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Not authenticated");
  }

  try {
    const client = await clientPromise;
    const db = client.db("cobble");
    await db
      .collection("cobbles")
      .updateOne({ _id: new ObjectId(id), userId }, { $set: { isPublic } });
  } catch (e) {
    console.error(e);
    throw new Error(e as string);
  }

  revalidatePath("/user/collection");
  revalidatePath("/cairn");
}