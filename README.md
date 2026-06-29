# relaychat

Encrypted terminal group chat over ntfy.

## Start

```sh
npm install
npm run build
npm run start -- create friends --nick alice
npm run start -- invite
npm run start
```

Friend joins:

```sh
npm run start -- join '<invite>' --nick bob
npm run start
```

## Chat commands

```txt
/nick name
/clear
/quit
```

## Notes

Messages are encrypted locally with AES-GCM before being posted to ntfy. The invite contains the ntfy topic and room key. Anyone with the invite can join, so treat it like a password.

History is local in `~/.relaychat/history.jsonl`.
