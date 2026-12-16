import mongoose from 'mongoose';
import { after, before } from 'node:test';

const DEFAULT_TEST_URI = 'mongodb://localhost:27017/frigga_app_test';

function databaseName(uri) {
  let parsed;
  try {
    parsed = new URL(uri);
  } catch {
    throw new Error('MONGO_URI_TEST must be a valid MongoDB URI');
  }
  const name = decodeURIComponent(parsed.pathname.replace(/^\/+/, ''));
  if (!name) throw new Error('MONGO_URI_TEST must include a database name');
  return name;
}

export async function connectTestDatabase() {
  const uri = process.env.MONGO_URI_TEST || DEFAULT_TEST_URI;
  const targetDatabase = databaseName(uri);
  if (targetDatabase === 'frigga_app') {
    throw new Error('Refusing to run API tests against the dev database frigga_app');
  }
  if (mongoose.connection.readyState !== 0) {
    throw new Error('Test database helper requires a disconnected Mongoose connection');
  }

  await mongoose.connect(uri);
  if (mongoose.connection.name === 'frigga_app') {
    await mongoose.disconnect();
    throw new Error('Refusing to use the dev database frigga_app for API tests');
  }
}

export async function dropTestDatabase() {
  try {
    if (mongoose.connection.readyState !== 1) return;
    if (mongoose.connection.name === 'frigga_app') {
      throw new Error('Refusing to drop the dev database frigga_app');
    }
    await mongoose.connection.dropDatabase();
  } finally {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  }
}

export function useTestDatabase() {
  before(connectTestDatabase);
  after(dropTestDatabase);
}
