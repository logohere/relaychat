import type { RoomConfig } from './types.js';

const PREFIX = 'relaychat://join?';

export function encodeInvite(room: RoomConfig): string {
  const params = new URLSearchParams({
    room: room.name,
    topic: room.topic,
    key: room.key,
  });
  return `${PREFIX}${params.toString()}`;
}

export function decodeInvite(invite: string, nick: string): RoomConfig {
  if (!invite.startsWith(PREFIX)) {
    throw new Error('Invalid invite');
  }
  const params = new URLSearchParams(invite.slice(PREFIX.length));
  const name = params.get('room');
  const topic = params.get('topic');
  const key = params.get('key');
  if (!name || !topic || !key) {
    throw new Error('Invite missing room, topic, or key');
  }
  return { name, topic, key, nick };
}
