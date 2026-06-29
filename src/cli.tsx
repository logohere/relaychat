#!/usr/bin/env node
import React from 'react';
import { render } from 'ink';
import { createRoomKey, createTopic } from './crypto.js';
import { decodeInvite, encodeInvite } from './invite.js';
import { getCurrentRoom, saveRoom } from './store.js';
import { App } from './app.js';
import type { RoomConfig } from './types.js';

const args = process.argv.slice(2);
const command = args[0];

async function main() {
  if (command === 'create') {
    const name = args[1] ?? 'friends';
    const nick = getFlag('--nick') ?? process.env.USER ?? 'me';
    const room: RoomConfig = {
      name,
      nick,
      topic: createTopic(),
      key: createRoomKey(),
    };
    await saveRoom(room);
    console.log(`created room: ${name}`);
    console.log(`invite: ${encodeInvite(room)}`);
    return;
  }

  if (command === 'join') {
    const invite = args[1];
    if (!invite) {
      throw new Error('usage: relaychat join <invite> [--nick name]');
    }
    const nick = getFlag('--nick') ?? process.env.USER ?? 'me';
    const room = decodeInvite(invite, nick);
    await saveRoom(room);
    console.log(`joined room: ${room.name}`);
    return;
  }

  if (command === 'invite') {
    const room = await getCurrentRoom();
    if (!room) {
      throw new Error('no room configured; run relaychat create friends');
    }
    console.log(encodeInvite(room));
    return;
  }

  if (command === 'help' || command === '--help' || command === '-h') {
    printHelp();
    return;
  }

  const room = await getCurrentRoom();
  if (!room) {
    printHelp();
    throw new Error('no room configured');
  }

  render(<App room={room} />);
}

function getFlag(name: string): string | null {
  const index = args.indexOf(name);
  if (index === -1) {
    return null;
  }
  return args[index + 1] ?? null;
}

function printHelp() {
  console.log(`relaychat

commands:
  relaychat create friends --nick alice
  relaychat invite
  relaychat join <invite> --nick bob
  relaychat

inside chat:
  /nick name
  /clear
  /quit
`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
