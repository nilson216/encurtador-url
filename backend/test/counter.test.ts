import assert from "node:assert/strict";
import { mock, test } from "node:test";

Object.assign(process.env, {
  NODE_ENV: "test",
  BASE_URL: "http://short.test",
  MONGO_URL: "mongodb://127.0.0.1:1",
  REDIS_URL: "",
  HASHIDS_SALT: "test-salt",
});

const { redis } = await import("../src/lib/redis.js");
const { COUNTER_KEY, COUNTER_START, countersCollection, initializeCounter, nextId } =
  await import("../src/lib/counter.js");

test("uses MongoDB as the counter when Redis is not configured", async () => {
  assert.equal(redis, null);

  let storedValue: number | null = null;

  const updateOne = mock.method(
    countersCollection,
    "updateOne",
    async (
      _filter: unknown,
      update: { $setOnInsert: { value: number } },
    ) => {
      storedValue ??= update.$setOnInsert.value;
      return { acknowledged: true };
    },
  );
  mock.method(countersCollection, "findOneAndUpdate", async () => {
    assert.notEqual(storedValue, null);
    storedValue = (storedValue ?? 0) + 1;
    return { _id: COUNTER_KEY, value: storedValue };
  });

  await initializeCounter();
  await initializeCounter();

  assert.equal(updateOne.mock.callCount(), 2);
  assert.equal(await nextId(), COUNTER_START);
  assert.equal(await nextId(), COUNTER_START + 1);
});
