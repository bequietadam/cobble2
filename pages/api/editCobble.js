import clientPromise from "../../lib/mongodb";
import { ObjectId } from "mongodb";
import { getAuth } from "@clerk/nextjs/server";

export default async function editCobble(req, res) {
  try {
    const { userId } = getAuth(req);
    if (!userId) {
      res.status(401);
      return;
    }

    const client = await clientPromise;
    const db = client.db("cobble");
    const { id } = req.query;
    const { title, preset, files, activeFile, resizeValue } = JSON.parse(req.body);


    const cobble = await db.collection("cobbles").updateOne(
      {
        _id: new ObjectId(id),
        $or: [{ userId }, { userId: { $exists: false } }],
      },
      {
        $set: {
          title: title,
          preset: preset,
          files: files,
          activeFile: activeFile,
          resizeValue: resizeValue,
        },
      }
    );

    if (cobble.matchedCount === 0) {
      res.status(403);
      return;
    }

    res.json(cobble);
  } catch (e) {
    console.error(e);
    throw new Error(e).message;
  }
};