import { Db, MongoClient } from "mongodb";
import { env } from "../config/env.js";

let client: MongoClient | undefined;
let database: Db | undefined;

export async function connectDatabase(): Promise<Db> {
  if (database) return database;
  client = new MongoClient(env.mongoUri());
  await client.connect();
  database = client.db(env.mongoDbName());
  return database;
}

export function getDatabase(): Db {
  if (!database) throw new Error("Database not connected. Call connectDatabase() first.");
  return database;
}

export async function closeDatabase(): Promise<void> {
  await client?.close();
  client = undefined;
  database = undefined;
}
