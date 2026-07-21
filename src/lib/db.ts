import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error(
    'MONGODB_URI is not set. Add it to .env.local (see .env.example).'
  );
}

/**
 * Next.js dev mode hot-reloads modules on every file change, which would
 * normally open a fresh MongoDB connection each time and quickly exhaust
 * the connection pool. We cache the connection (and the in-flight promise)
 * on the global object, which survives module reloads in dev but not
 * across separate server instances — exactly what we want.
 */
interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  // eslint-disable-next-line no-var
  var _mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global._mongooseCache ?? {
  conn: null,
  promise: null,
};

if (!global._mongooseCache) {
  global._mongooseCache = cached;
}

export async function connectDB(): Promise<typeof mongoose> {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI as string, {
      bufferCommands: false,
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    // Reset so the next call retries instead of reusing a rejected promise
    cached.promise = null;
    throw err;
  }

  return cached.conn;
}

export default connectDB;
