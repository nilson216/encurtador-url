import { Cluster, Redis } from "ioredis";

import { Resource } from "sst";

import { env, isSstLinked } from "./env.js";

const createSstCluster = () =>
  new Cluster(
    [
      {
        host: Resource.MyRedis.host,
        port: Resource.MyRedis.port,
      },
    ],
    {
      redisOptions: {
        tls: { checkServerIdentity: () => undefined },
        username: Resource.MyRedis.username,
        password: Resource.MyRedis.password,
      },
    },
  );

const createClient = (): Redis | Cluster | null => {
  if (isSstLinked) {
    return createSstCluster();
  }

  if (env.REDIS_URL) {
    return new Redis(env.REDIS_URL);
  }

  return null;
};

export const redis = createClient();
