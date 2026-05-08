import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import type { TokenRecord } from "./types.js";

const DATA_DIR = path.resolve(process.cwd(), "data");
const TOKENS_FILE = path.join(DATA_DIR, "tokens.json");

type TokenMap = Record<string, TokenRecord>;

async function ensureStore(): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
}

export async function readTokens(): Promise<TokenMap> {
  await ensureStore();
  try {
    const raw = await readFile(TOKENS_FILE, "utf8");
    return JSON.parse(raw) as TokenMap;
  } catch {
    return {};
  }
}

export async function writeTokens(tokens: TokenMap): Promise<void> {
  await ensureStore();
  await writeFile(TOKENS_FILE, JSON.stringify(tokens, null, 2), "utf8");
}

export async function saveToken(token: TokenRecord): Promise<void> {
  const tokens = await readTokens();
  tokens[String(token.user_id)] = token;
  await writeTokens(tokens);
}

export async function getToken(storeId: number): Promise<TokenRecord | null> {
  const tokens = await readTokens();
  return tokens[String(storeId)] ?? null;
}
