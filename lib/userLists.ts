"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import clientPromise from "./mongodb";
import { ObjectId } from "mongodb";

export async function createList(name: string) {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Not authenticated");
  }

  try {
    const client = await clientPromise;
    const db = client.db("cobble");
    await db.collection("lists").insertOne({ userId, name });
  } catch (e) {
    console.error(e);
    throw new Error(e as string);
  }

  revalidatePath("/user/collection");
}

export async function addCobbleToList(id: string, name: string) {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Not authenticated");
  }

  try {
    const client = await clientPromise;
    const db = client.db("cobble");
    await db
      .collection("cobbles")
      .updateOne(
        { _id: new ObjectId(id), userId },
        { $addToSet: { lists: name } },
      );
    await db
      .collection("lists")
      .updateOne(
        { userId, name },
        { $setOnInsert: { userId, name } },
        { upsert: true },
      );
  } catch (e) {
    console.error(e);
    throw new Error(e as string);
  }

  revalidatePath("/user/collection");
}

export async function removeCobbleFromList(id: string, name: string) {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Not authenticated");
  }

  try {
    const client = await clientPromise;
    const db = client.db("cobble");
    // mongodb driver 6.20 PullOperator typing rejects a scalar value for an
    // untyped collection; the update doc is a plain loose document here.
    const update: Record<string, any> = { $pull: { lists: name } };
    await db
      .collection("cobbles")
      .updateOne({ _id: new ObjectId(id), userId }, update);
  } catch (e) {
    console.error(e);
    throw new Error(e as string);
  }

  revalidatePath("/user/collection");
}