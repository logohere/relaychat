import WebSocket from 'ws';
import type { EncryptedEnvelope } from './types.js';

const BASE_URL = 'https://ntfy.sh';

type SubscribeOptions = {
  onEnvelope: (envelope: EncryptedEnvelope) => void;
  onStatus?: (status: string) => void;
};

export async function publishEnvelope(topic: string, envelope: EncryptedEnvelope): Promise<void> {
  const response = await fetch(`${BASE_URL}/${encodeURIComponent(topic)}`, {
    method: 'POST',
    headers: {
      Title: 'relaychat',
      Priority: 'low',
    },
    body: JSON.stringify(envelope),
  });

  if (!response.ok) {
    throw new Error(`ntfy publish failed: ${response.status}`);
  }
}

export function subscribe(topic: string, options: SubscribeOptions): () => void {
  let closed = false;
  let socket: WebSocket | null = null;
  let retryTimer: NodeJS.Timeout | null = null;

  const connect = () => {
    if (closed) {
      return;
    }

    options.onStatus?.('connecting');
    socket = new WebSocket(`wss://ntfy.sh/${encodeURIComponent(topic)}/ws`);

    socket.on('open', () => options.onStatus?.('online'));

    socket.on('message', (data) => {
      try {
        const event = JSON.parse(data.toString()) as { event?: string; message?: string };
        if (event.event !== 'message' || !event.message) {
          return;
        }
        options.onEnvelope(JSON.parse(event.message) as EncryptedEnvelope);
      } catch {
        // Ignore malformed or non-relaychat messages on the topic.
      }
    });

    socket.on('close', () => {
      options.onStatus?.('offline');
      if (!closed) {
        retryTimer = setTimeout(connect, 1500);
      }
    });

    socket.on('error', () => {
      socket?.close();
    });
  };

  connect();

  return () => {
    closed = true;
    if (retryTimer) {
      clearTimeout(retryTimer);
    }
    socket?.close();
  };
}
