import { mongoClient } from "./mongo.js";
import { env } from "./env.js";
import { redis } from "./redis.js";

interface CounterDocument {
  _id: string;
  value: number;
}

export const COUNTER_KEY = "url:counter";

export const COUNTER_START = 238_328;

export const countersCollection = mongoClient
  .db(env.MONGO_DB_NAME)
  .collection<CounterDocument>("counters");

export const initializeCounter = async () => {
  if (redis) {
    await redis.set(COUNTER_KEY, COUNTER_START - 1, "NX");
    return;
  }

  await countersCollection.updateOne(
    { _id: COUNTER_KEY },
    { $setOnInsert: { value: COUNTER_START - 1 } },
    { upsert: true },
  );
};

export const nextId = async (): Promise<number> => {
  if (redis) {
    return redis.incr(COUNTER_KEY);
  }

  const counter = await countersCollection.findOneAndUpdate(
    { _id: COUNTER_KEY },
    { $inc: { value: 1 } },
    { returnDocument: "after" },
  );

  if (!counter) {
    throw new Error("URL counter was not initialized");
  }

  return counter.value;
};
