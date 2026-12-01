import assert from "node:assert/strict";
import { after, before, mock, test } from "node:test";

import Fastify, { type FastifyInstance } from "fastify";
import {
  serializerCompiler,
  validatorCompiler,
} from "fastify-type-provider-zod";

Object.assign(process.env, {
  NODE_ENV: "test",
  BASE_URL: "http://short.test/",
  MONGO_URL: "mongodb://127.0.0.1:1",
  REDIS_URL: "redis://127.0.0.1:1",
  HASHIDS_SALT: "test-salt",
});

const { redis } = await import("../src/lib/redis.js");
const { COUNTER_START } = await import("../src/lib/counter.js");
const { urlsCollection } = await import("../src/lib/mongo.js");
const { urlRoutes } = await import("../src/routes/urls.js");

assert.ok(redis);
redis.disconnect();

const storedUrls = new Map<number, { _id: number; longUrl: string }>();
let counter = COUNTER_START - 1;

mock.method(redis, "incr", async () => ++counter);
mock.method(
  urlsCollection,
  "insertOne",
  async (document: { _id: number; longUrl: string }) => {
    storedUrls.set(document._id, document);
    return { acknowledged: true, insertedId: document._id };
  },
);
mock.method(
  urlsCollection,
  "findOne",
  async (filter: { _id: number }) => storedUrls.get(filter._id) ?? null,
);

let app: FastifyInstance;

before(async () => {
  app = Fastify();
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  await app.register(urlRoutes);
  await app.ready();
});

after(async () => {
  await app.close();
});

test("shortens a URL and redirects the short code to it", async () => {
  const longUrl = "https://example.com/some/long/path?query=1";

  const created = await app.inject({
    method: "POST",
    url: "/api/shorten",
    payload: { url: longUrl },
  });

  assert.equal(created.statusCode, 201);
  const body = created.json();
  assert.equal(body.longUrl, longUrl);
  assert.match(body.shortCode, /^[0-9a-zA-Z]+$/);
  assert.equal(body.shortUrl, `http://short.test/${body.shortCode}`);

  const redirected = await app.inject({
    method: "GET",
    url: `/${body.shortCode}`,
  });

  assert.equal(redirected.statusCode, 301);
  assert.equal(redirected.headers.location, longUrl);
});

test("gives each shortened URL a different short code", async () => {
  const shorten = () =>
    app.inject({
      method: "POST",
      url: "/api/shorten",
      payload: { url: "https://example.com" },
    });

  const [first, second] = await Promise.all([shorten(), shorten()]);

  assert.notEqual(first.json().shortCode, second.json().shortCode);
});

test("answers 404 for a short code that was never created", async () => {
  const valid = await app.inject({ method: "GET", url: "/abc123" });
  const invalid = await app.inject({ method: "GET", url: "/not-base62!" });

  assert.equal(valid.statusCode, 404);
  assert.equal(valid.json().code, "NOT_FOUND");
  assert.equal(invalid.statusCode, 404);
});

test("rejects a URL that is not http or https", async () => {
  const response = await app.inject({
    method: "POST",
    url: "/api/shorten",
    payload: { url: "ftp://example.com/file" },
  });

  assert.equal(response.statusCode, 400);
});
