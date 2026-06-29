import { mkdir, readFile, writeFile, appendFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
import type { RoomConfig, StoredMessage } from './types.js';

const baseDir = path.join(homedir(), '.relaychat');
const configPath = path.join(baseDir, 'config.json');
const historyPath = path.join(baseDir, 'history.jsonl');

type ConfigFile = {
  currentRoom?: string;
  rooms: Record<string, RoomConfig>;
};

async function ensureBaseDir(): Promise<void> {
  await mkdir(baseDir, { recursive: true });
}

async function readConfig(): Promise<ConfigFile> {
  await ensureBaseDir();
  try {
    return JSON.parse(await readFile(configPath, 'utf8')) as ConfigFile;
  } catch {
    return { rooms: {} };
  }
}

async function writeConfig(config: ConfigFile): Promise<void> {
  await ensureBaseDir();
  await writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`, 'utf8');
}

export async function saveRoom(room: RoomConfig): Promise<void> {
  const config = await readConfig();
  config.rooms[room.name] = room;
  config.currentRoom = room.name;
  await writeConfig(config);
}

export async function getCurrentRoom(): Promise<RoomConfig | null> {
  const config = await readConfig();
  const name = config.currentRoom;
  return name ? config.rooms[name] ?? null : null;
}

export async function listRooms(): Promise<RoomConfig[]> {
  const config = await readConfig();
  return Object.values(config.rooms);
}

export async function setNick(nick: string): Promise<RoomConfig | null> {
  const config = await readConfig();
  if (!config.currentRoom) {
    return null;
  }
  const room = config.rooms[config.currentRoom];
  if (!room) {
    return null;
  }
  room.nick = nick;
  await writeConfig(config);
  return room;
}

export async function appendMessage(message: StoredMessage): Promise<void> {
  await ensureBaseDir();
  await appendFile(historyPath, `${JSON.stringify(message)}\n`, 'utf8');
}

export async function loadMessages(roomName: string, limit = 80): Promise<StoredMessage[]> {
  await ensureBaseDir();
  try {
    const raw = await readFile(historyPath, 'utf8');
    return raw
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line) as StoredMessage)
      .filter((message) => message.room === roomName)
      .slice(-limit);
  } catch {
    return [];
  }
}
