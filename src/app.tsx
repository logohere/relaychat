import React, { useEffect, useMemo, useState } from 'react';
import { Box, Text, useApp, useInput } from 'ink';
import TextInput from 'ink-text-input';
import { randomUUID } from 'node:crypto';
import { appendMessage, loadMessages, setNick } from './store.js';
import { encryptJson, decryptJson } from './crypto.js';
import { publishEnvelope, subscribe } from './ntfy.js';
import { classifyUrl, extractUrls } from './preview.js';
import type { ChatPayload, RoomConfig, StoredMessage } from './types.js';

type Props = {
  room: RoomConfig;
};

export function App({ room: initialRoom }: Props) {
  const app = useApp();
  const [room, setRoom] = useState(initialRoom);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<StoredMessage[]>([]);
  const [status, setStatus] = useState('starting');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    void loadMessages(room.name).then(setMessages);
  }, [room.name]);

  useEffect(() => {
    return subscribe(room.topic, {
      onStatus: setStatus,
      onEnvelope: async (envelope) => {
        try {
          const payload = decryptJson<ChatPayload>(envelope, room.key);
          if (payload.room !== room.name) {
            return;
          }
          const stored: StoredMessage = { ...payload, receivedAt: Date.now() };
          setMessages((current) => {
            if (current.some((message) => message.id === stored.id)) {
              return current;
            }
            return [...current.slice(-120), stored];
          });
          await appendMessage(stored);
        } catch {
          // Ignore messages not encrypted for this room.
        }
      },
    });
  }, [room.key, room.name, room.topic]);

  useInput((inputKey, key) => {
    if (key.escape || (key.ctrl && inputKey === 'c')) {
      app.exit();
    }
  });

  const visibleMessages = useMemo(() => messages.slice(-24), [messages]);

  const submit = async (value: string) => {
    const text = value.trim();
    if (!text) {
      return;
    }
    setInput('');

    if (text === '/quit') {
      app.exit();
      return;
    }

    if (text.startsWith('/nick ')) {
      const nick = text.slice('/nick '.length).trim();
      if (!nick) {
        setNotice('usage: /nick name');
        return;
      }
      const updated = await setNick(nick);
      if (updated) {
        setRoom(updated);
        setNotice(`nick set to ${nick}`);
      }
      return;
    }

    if (text === '/clear') {
      setMessages([]);
      setNotice('screen cleared');
      return;
    }

    const payload: ChatPayload = {
      id: randomUUID(),
      room: room.name,
      nick: room.nick,
      text,
      sentAt: Date.now(),
    };

    try {
      await publishEnvelope(room.topic, encryptJson(payload, room.key));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'send failed');
    }
  };

  return (
    <Box flexDirection="column" height="100%">
      <Box borderStyle="round" paddingX={1} justifyContent="space-between">
        <Text bold>#{room.name}</Text>
        <Text>{room.nick} · {status}</Text>
      </Box>

      <Box flexDirection="column" borderStyle="round" paddingX={1} flexGrow={1}>
        {visibleMessages.length === 0 ? (
          <Text dimColor>no messages yet</Text>
        ) : (
          visibleMessages.map((message) => (
            <MessageLine key={message.id} message={message} self={message.nick === room.nick} />
          ))
        )}
      </Box>

      {notice ? <Text dimColor>{notice}</Text> : null}

      <Box borderStyle="round" paddingX={1}>
        <Text>&gt; </Text>
        <TextInput value={input} onChange={setInput} onSubmit={submit} />
      </Box>

      <Text dimColor>/nick name · /clear · /quit · Esc</Text>
    </Box>
  );
}

function MessageLine({ message, self }: { message: StoredMessage; self: boolean }) {
  const time = new Date(message.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const previews = extractUrls(message.text).map(classifyUrl);

  return (
    <Box flexDirection="column" marginBottom={previews.length ? 1 : 0}>
      <Text>
        <Text dimColor>{time}</Text> <Text bold color={self ? 'cyan' : undefined}>{message.nick}</Text>: {message.text}
      </Text>
      {previews.map((preview) => (
        <Text key={preview.url} dimColor>  ↳ {preview.label}: {preview.url}</Text>
      ))}
    </Box>
  );
}
