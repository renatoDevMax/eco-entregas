import { fixDnsForMongo, toDirectMongoUrl } from "@/lib/fix-dns";
import mongoose from "mongoose";

fixDnsForMongo();

const MONGO_URL = process.env.MONGO_URL;

if (!MONGO_URL) {
  throw new Error("Defina MONGO_URL no arquivo .env.local");
}

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global.mongooseCache ?? {
  conn: null,
  promise: null,
};

if (!global.mongooseCache) {
  global.mongooseCache = cached;
}

export async function connectDB() {
  fixDnsForMongo();

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = (async () => {
      const uri = await toDirectMongoUrl(MONGO_URL!);
      return mongoose.connect(uri, {
        dbName: "EcoClean",
        bufferCommands: false,
        serverSelectionTimeoutMS: 20000,
      });
    })().catch((error) => {
      cached.promise = null;
      throw error;
    });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}
