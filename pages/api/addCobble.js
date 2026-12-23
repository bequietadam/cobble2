import clientPromise from "../../lib/mongodb";
import { getAuth } from "@clerk/nextjs/server";

export default async function addCobble(req, res) {
  try {
    const { userId } = getAuth(req);
    if (!userId) {
      res.status(401);
      return;
    }

    const client = await clientPromise;
    const db = client.db("cobble");
    const { title, preset, files, activeFile, resizeValue } = JSON.parse(req.body);

    const cobble = await db.collection("cobbles").insertOne({
      userId,
      title,
      preset,
      files,
      activeFile,
      resizeValue,
      isPublic: false,
    });
    res.json(cobble);
  } catch (e) {
    console.error(e);
    throw new Error(e).message;
  }
};
