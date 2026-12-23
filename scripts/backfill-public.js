// One-time migration: make all legacy cobbles public AND owned by the operator.
//
// Usage:
//   MONGODB_URI=<your-connection-string> node scripts/backfill-public.js <clerkUserId>
//
// Idempotent: the `{ userId: { $exists: false } }` filter guarantees that
// re-running never touches docs that already have a userId.
//
// Plain CommonJS, mirrors lib/mongodb.ts (reads process.env.MONGODB_URI
// directly, uses the `mongodb` package already in dependencies). No dotenv.

const { MongoClient } = require('mongodb')

// --- Arg validation FIRST (before any connection is attempted) ---
const userId = process.argv[2]
if (typeof userId !== 'string' || userId.length === 0) {
  console.error(
    'Error: missing operator Clerk user id.\n' +
      'Usage: MONGODB_URI=<connection-string> node scripts/backfill-public.js <clerkUserId>'
  )
  process.exit(1)
}

// --- Env guard (mirrors lib/mongodb.ts's MONGODB_URI requirement) ---
if (!process.env.MONGODB_URI) {
  console.error(
    'Error: missing environment variable: "MONGODB_URI".\n' +
      'Supply it inline, e.g.:\n' +
      '  MONGODB_URI=<connection-string> node scripts/backfill-public.js <clerkUserId>'
  )
  process.exit(1)
}

const uri = process.env.MONGODB_URI
const options = {}

async function main() {
  const client = new MongoClient(uri, options)
  try {
    await client.connect()
    const db = client.db('cobble')
    const result = await db
      .collection('cobbles')
      .updateMany(
        { userId: { $exists: false } },
        { $set: { isPublic: true, userId } }
      )
    console.log(
      `Backfill complete: matchedCount=${result.matchedCount}, modifiedCount=${result.modifiedCount}`
    )
  } finally {
    await client.close()
  }
}

main().catch((err) => {
  console.error('Backfill failed:', err)
  process.exit(1)
})