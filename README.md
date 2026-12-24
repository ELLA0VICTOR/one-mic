# One Mic

**One person speaks. Everyone in the room reads it live, in their own language.**

One person's Pi payment opens a language for the whole room, not only for the person who paid.

- **Open it in Pi Browser:** https://onemic8438.pinet.com
- **Test version (Test Pi):** https://onemic9386.pinet.com

Built for the Pi Next hackathon. This is work in progress; see [what works today](#what-works-today).

## How it works

1. The speaker signs in with Pi and starts a room. They get a QR code, a link and a six-character code.
2. People join on their own phones and pick a language. Joining and reading the speaker's own words is free.
3. The speaker talks. Each sentence appears on every phone.
4. Someone opens a language by paying in Pi. Everyone who picked that language gets it for an hour, including what was said earlier.

The speaker speaks English for now. Readers can choose English, French, Portuguese, Spanish, Vietnamese, Indonesian, Chinese, Korean, Hindi, Arabic, Yoruba or Hausa.

## What works today

| Part | State on 24 December 2026 |
|---|---|
| Pi sign-in | Works in Pi Browser on an iPhone |
| Live English captions | Works in Pi Browser on an iPhone, with a computer reading along |
| Translation | Works in our own tests. Not yet tried on real phones |
| Pi payment | Written and rehearsed against a pretend Pi server. No Test Pi or real Pi payment has been made yet, so payments are switched off online |
| Android, noisy rooms, large audiences, talks near an hour | Not tested |

Captions and translations are automatic and can be wrong. No native speaker has checked the translations.

## How a payment is protected

The server asks Pi about every payment and never trusts the phone. The rules are in [`pay.js`](app/src/pay.js).

- The amount, the Pi network, the room and the person paying must all match.
- A payment opens a language once, however many times it is reported.
- If two people pay for the same language, the second payment adds another hour.
- If the room closes before the payment arrives, the person keeps a free unlock for another room.

## Privacy and limits

- One Mic does not save sound. It goes to ElevenLabs to be turned into text.
- Sentences go through Vercel AI Gateway to Google or OpenAI models to be translated.
- A room's text is set to be deleted 24 hours after the room ends.
- When someone opens a language, the room sees their Pi username.
- A room allows 60 minutes of speaking, 50 readers and 5 open languages. A daily limit covers the whole app.

## Where things are

| File | What it does |
|---|---|
| [`app/src/room.js`](app/src/room.js) | One room: sound in, sentences out, reconnecting, time limits |
| [`app/src/text.js`](app/src/text.js), [`translate.js`](app/src/translate.js) | Splits speech into sentences and translates each one once for all open languages |
| [`app/src/pay.js`](app/src/pay.js), [`till.js`](app/src/till.js) | Payment rules, and a record of each payment |
| [`app/public/app.js`](app/public/app.js) | The home, speaker and reader screens |
| [`app/public/silk.js`](app/public/silk.js) | The satin ribbon, drawn in 3D without a library. [`ribbon.js`](app/public/ribbon.js) is the flat version for phones that cannot draw it |

It runs on Cloudflare Workers, with one Durable Object per room.

## Run it on your computer

You need Node.js 22.19 or newer.

```
cd app
npm install
npm test
```

The tests are free and need no keys. To run the app itself, copy `.dev.vars.example` to `.dev.vars`, add an ElevenLabs key and a Vercel AI Gateway key, then:

```
npm run dev
```

On your own computer you can start a room without Pi sign-in and open a language without paying. The online versions do not allow either.

## Credits

- Fonts: Geom and Geist Mono. Their licences are in [`app/public/font`](app/public/font).
- QR codes: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase, MIT licence.
