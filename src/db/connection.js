const { MongoClient, ObjectId } = require("mongodb");
const env = require("../config/env");

let client;
let database;

async function connect() {
  if (database) {
    return database;
  }

  client = new MongoClient(env.mongodbUri);
  await client.connect();
  database = client.db(env.mongodbDbName);
  return database;
}

function getDb() {
  if (!database) {
    throw new Error("Database connection has not been initialized");
  }

  return database;
}

function getCollection(name) {
  return getDb().collection(name);
}

function toObjectId(value) {
  if (value instanceof ObjectId) {
    return value;
  }

  return new ObjectId(String(value));
}

function isValidObjectId(value) {
  return ObjectId.isValid(String(value));
}

async function close() {
  if (!client) {
    return;
  }

  await client.close();
  client = null;
  database = null;
}

module.exports = {
  connect,
  getDb,
  getCollection,
  toObjectId,
  isValidObjectId,
  close,
};
