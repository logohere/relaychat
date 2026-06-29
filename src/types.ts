export type RoomConfig = {
  name: string;
  topic: string;
  key: string;
  nick: string;
};

export type ChatPayload = {
  id: string;
  room: string;
  nick: string;
  text: string;
  sentAt: number;
};

export type StoredMessage = ChatPayload & {
  receivedAt: number;
};

export type EncryptedEnvelope = {
  v: 1;
  iv: string;
  data: string;
};
