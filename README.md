<p align="center">
  <img src="app/public/icon.png" width="112" height="112" alt="One Mic logo: a white microphone on blue" />
</p>

<h1 align="center">One Mic</h1>

<p align="center">
  <img src="https://img.shields.io/badge/JavaScript-ES_Modules-F7DF1E?style=for-the-badge&logo=javascript&logoColor=F7DF1E&labelColor=20232A" alt="JavaScript ES modules" />
  <img src="https://img.shields.io/badge/Cloudflare-Workers-F38020?style=for-the-badge&logo=cloudflare&logoColor=F38020&labelColor=20232A" alt="Cloudflare Workers" />
  <img src="https://img.shields.io/badge/Durable_Objects-SQLite-F38020?style=for-the-badge&logo=sqlite&logoColor=F38020&labelColor=20232A" alt="Durable Objects with SQLite" />
  <img src="https://img.shields.io/badge/WebGL-2-C8102E?style=for-the-badge&logo=webgl&logoColor=C8102E&labelColor=20232A" alt="WebGL 2" />
  <img src="https://img.shields.io/badge/Node.js-22.19%2B-5FA04E?style=for-the-badge&logo=nodedotjs&logoColor=5FA04E&labelColor=20232A" alt="Node.js 22.19 or newer" />
</p>
<p align="center">
  <img src="https://img.shields.io/badge/Pi_SDK-2.0-2350E6?style=for-the-badge&labelColor=20232A" alt="Pi SDK 2.0" />
  <img src="https://img.shields.io/badge/ElevenLabs-Scribe_v3_Live-7CCBFF?style=for-the-badge&logo=elevenlabs&logoColor=7CCBFF&labelColor=20232A" alt="ElevenLabs Scribe v3 Live" />
  <img src="https://img.shields.io/badge/Vercel-AI_Gateway-C4E538?style=for-the-badge&logo=vercel&logoColor=C4E538&labelColor=20232A" alt="Vercel AI Gateway" />
  <img src="https://img.shields.io/badge/License-MIT-00805A?style=for-the-badge&labelColor=20232A" alt="MIT license" />
</p>

<p align="center"><strong>Speak once. Everyone understands.</strong></p>

<p align="center">
  One person speaks, and everyone in the room reads it live on their own phone, in their own language.<br />
  One person's Pi payment opens a language for the whole room.
</p>

<p align="center">
  <a href="https://youtu.be/1dOWjwWYJBI">Watch the video (2:13)</a> ·
  <a href="https://one-mic.deadletter.workers.dev/#sample">Try the sample</a> ·
  <a href="#for-judges">For judges</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#getting-started">Getting started</a> ·
  <a href="#license">License</a>
</p>

<p align="center">
  <img src="media/screens.png" alt="Four phone screens from the sample room: the home page, French before it is opened, French after it is opened, and Arabic" />
</p>

## For judges

### See it in one minute, in any browser

No Pi Browser, account, wallet or second person needed.

1. Open the **[sample room](https://one-mic.deadletter.workers.dev/#sample)**. Words start to appear.
2. Tap **English** at the top and choose another language, such as **Français**.
3. Tap **Open French · free here**. The room changes colour, and the earlier sentences turn French.
4. Wait a few seconds. Someone else in the sample opens Spanish, and you can read that too without opening it yourself.

The sample is labelled as a sample in the app. Its speech was written in advance and played as text, without sound. One Mic's own translator made the translations.

### Test it live with Test Pi

You need Pi Browser on a phone, a Pi wallet switched to **Testnet** with some Test Pi, and a second screen such as a computer.

| Step | Where | Do this | You should see |
| --- | --- | --- | --- |
| 1 | Phone | Open **https://onemic9386.pinet.com** in Pi Browser and tap **Start a room** | Pi sign-in, then a room code and QR code |
| 2 | Computer | Open **https://one-mic-test.deadletter.workers.dev** and type the room code | "You're in" |
| 3 | Phone | Tap **Start speaking**, say a few sentences in English, then tap **Stop** | Your words on both screens |
| 4 | Computer | Choose **Français** | French is locked, and the English words stay readable |
| 5 | Phone | Tap the back arrow, join with the same code and choose **Français**. Tap **Open French · 1 test Pi** and approve it | French on **both** screens, including what you said earlier |

The Mainnet app is at **https://onemic8438.pinet.com** in Pi Browser. **Payments there use real Pi:** opening a language costs 1 Pi, and it can't be sent back. To try it without spending anything, use the sample room or the Test Pi version.

---

## Contents

- [Overview](#overview)
- [How it works](#how-it-works)
- [What is tested](#what-is-tested)
- [Architecture](#architecture)
- [Pi integration](#pi-integration)
- [Technology stack](#technology-stack)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [HTTP and WebSocket reference](#http-and-websocket-reference)
- [Development and validation](#development-and-validation)
- [Deployment](#deployment)
- [Repository structure](#repository-structure)
- [Data handling](#data-handling)
- [Known limits](#known-limits)
- [Contributing](#contributing)
- [License](#license)
- [Third-party notices](#third-party-notices)

## Overview

Pi communities meet across borders. A speaker uses one language, and some of the people listening miss part of what is said. A translation app helps one person at a time. One Mic helps the whole room at once.

| Capability | What it does |
| --- | --- |
| Live captions | Shows the speaker's words on every phone as they are spoken. Always free. |
| Shared languages | One payment opens a language for an hour for everyone in the room. |
| Catch-up | A newly opened language also covers what was said earlier. |
| Reconnecting | A phone that loses its connection gets the sentences it missed. |
| Easy joining | QR code, share link or a six-character code. Readers do not sign in. |
| Demand | The speaker sees how many people read each language, and which ones are waiting. |
| Sample room | Shows the idea in any browser, without sign-in or payment. |

**Reading: 40 languages.** Amharic, Arabic, Bengali, Czech, Dutch, English, Filipino, French, German, Greek, Hausa, Hindi, Hungarian, Igbo, Indonesian, Italian, Japanese, Korean, Malay, Marathi, Nepali, Persian, Polish, Portuguese, Punjabi, Romanian, Russian, Simplified Chinese, Spanish, Swahili, Tamil, Telugu, Thai, Traditional Chinese, Turkish, Ukrainian, Urdu, Uzbek, Vietnamese and Yoruba.

**Speaking: 34 of them.** The speaker picks a language before starting. Amharic, Igbo, Thai, Traditional Chinese, Urdu and Yoruba are for reading only. For Mandarin, choose Simplified Chinese.

Up to five languages can be open in one room at the same time.

The satin ribbon is the idea in one picture: a black ribbon is the voice, and it turns and leaves as one coloured ribbon per language.

## How it works

1. **Start.** The speaker signs in with Pi and gets a room.
2. **Join.** People scan the QR code or type the room code, then pick a language.
3. **Speak.** Each finished sentence reaches every phone.
4. **Open.** Someone pays in Pi to open their language. The room sees who opened it.
5. **Read together.** Everyone who picked that language reads it, starting with what they missed.
6. **End.** The speaker ends the room. Its text is deleted 24 hours later.

## What is tested

State on 24 December 2026.

| Part | Result |
| --- | --- |
| Pi sign-in | Works in Pi Browser on an iPhone |
| Live English captions | Work in Pi Browser on an iPhone, with a computer reading along |
| Pi payment | One 1 Test Pi payment made from an iPhone, then confirmed by Pi as approved, verified and completed |
| Spoken languages | English with a real speaker. Spanish, Mandarin, Hindi and Arabic with short computer-made speech. The other 29 have not been tried |
| Translation quality | The sample room is translated into all 39 other languages by the app. No native speaker has checked them. Yoruba is the one we trust least |
| Payment refusals | Wrong payer, wrong amount and repeated reports are refused in automated tests |
| Translation | Every sentence arrived in our tests. In one 16-sentence run, French took about 1.1 seconds per sentence |
| Real Pi payment | Switched on since 24 December 2026. No real payment has been made yet |
| Android, noisy rooms, large audiences, talks near an hour | Not tested yet |

## Architecture

```mermaid
flowchart LR
    Speaker["Speaker's phone<br/>microphone"] -- "16 kHz sound" --> Worker["Cloudflare Worker"]
    Reader["Readers' phones"] <-- "WebSocket" --> Worker
    Worker --> Room[("Room<br/>Durable Object")]
    Worker --> Pay[("Payments<br/>Durable Object")]
    Room --> Meter[("Meter<br/>daily limits")]
    Room -- "sound" --> STT["ElevenLabs<br/>Scribe v3 Live"]
    STT -- "words" --> Room
    Room -- "one request per sentence" --> AI["Vercel AI Gateway<br/>Google and OpenAI models"]
    AI -- "all open languages" --> Room
    Pay <--> Pi["Pi Platform API"]
    Pay -- "open a language" --> Room
```

| Part | Responsibility |
| --- | --- |
| **Worker** | Serves the screens, checks Pi sign-in and passes each request to the right object |
| **Room** | Holds one room: the speech connection, sentences, translations, open languages, time limits and deletion |
| **Payments** | Holds one payment or one person's free unlocks, and handles one step at a time |
| **Meter** | Counts minutes and rooms for the whole app, so a busy day cannot run up a bill and one person cannot use it all |

**Choices that matter**

- **Translate once for everyone.** Each sentence is one request for all open languages, however many people read them.
- **Do not wait for silence.** Sentences are translated when they finish, not when the speaker pauses.
- **Never show a false translation.** A reply that only repeats the speaker's words is refused, and another model is tried. If all fail, readers see the speaker's own words.
- **Keep keys on the server.** No service key is ever sent to a phone.

## Pi integration

| Pi feature | How One Mic uses it | Code |
| --- | --- | --- |
| Sign-in | The server confirms every access token with Pi's `/v2/me` | [`index.js`](app/src/index.js) |
| User-to-app payment | Opens one language, in one room, for one hour | [`app.js`](app/public/app.js), [`pay.js`](app/src/pay.js) |
| Unfinished payments | Finished the next time the person signs in | [`app.js`](app/public/app.js) |
| PiNet | Share links open the app inside Pi Browser | [`wrangler.jsonc`](app/wrangler.jsonc) |

```mermaid
sequenceDiagram
    participant P as Reader's phone
    participant S as One Mic server
    participant Pi as Pi Platform
    participant R as Room
    P->>S: Can this language be opened?
    S-->>P: Yes
    P->>Pi: Create payment
    P->>S: Approve this payment
    S->>Pi: Read the payment
    Note over S: Check payer, amount, network and room
    S->>Pi: Approve
    P->>Pi: Reader approves in the wallet
    P->>S: Here is the transaction
    S->>Pi: Complete, then read it again
    Note over S: Continue only if Pi says it is verified
    S->>R: Open the language
    R-->>P: Everyone in the room can read it
```

The server decides from Pi's answer and never trusts the phone.

- **Counted once.** Reporting the same payment again changes nothing.
- **Two people pay for the same language.** The second payment adds another hour.
- **The room closes before the payment arrives.** The person gets a free unlock for another room.

## Technology stack

| Area | Technology |
| --- | --- |
| Screens | Plain JavaScript, HTML and CSS, with no framework or build step |
| Ribbon | WebGL 2 shaders written for this app, with a flat 2D version for phones that cannot draw it |
| Sound | Web Audio with an AudioWorklet, 16-bit mono at 16 kHz |
| Server | Cloudflare Workers |
| Storage | Durable Objects with SQLite |
| Live connection | WebSockets that reconnect by themselves |
| Speech to text | ElevenLabs Scribe v3 Live |
| Translation | Vercel AI Gateway, taking turns between Gemini 2.5 Flash Lite, GPT-4o mini and GPT-4.1 mini |
| Sign-in and payment | Pi SDK 2.0 and the Pi Platform API |
| Tests | Node.js test runner |

## Getting started

### Requirements

- **Node.js 22.19** or newer, with npm
- Git

### Install and check

```sh
git clone https://github.com/ELLA0VICTOR/one-mic.git
cd one-mic/app
npm ci
npm test
```

The tests are free and need no keys. You should see `pass 23` and `fail 0`.

### Run it

```sh
npm run dev
```

Open the address it prints, usually **http://localhost:8787**. The sample room works straight away.

To speak in a real room, copy `.dev.vars.example` to `.dev.vars`, add the two service keys below and restart. On your own computer you can start a room without Pi sign-in and open a language without paying. The online versions refuse both.

## Configuration

**Secrets** go in `.dev.vars` on your computer, and in Cloudflare secrets online.

| Name | Purpose |
| --- | --- |
| `ELEVENLABS_API_KEY` | Turns speech into text |
| `AI_GATEWAY_KEY` | Translates sentences through Vercel AI Gateway |
| `PI_NETWORK_API_KEY` | Approves and completes Pi payments. Without it, payments are switched off |
| `VALIDATION_KEY` | Proves to Pi that you own the web address |
| `SIGNIN`, `DEV_UNLOCK` | For your own computer only. Do not set them online |

**Settings** are in [`wrangler.jsonc`](app/wrangler.jsonc) for Testnet and [`wrangler.live.jsonc`](app/wrangler.live.jsonc) for Mainnet.

| Name | Testnet | Mainnet | Purpose |
| --- | --- | --- | --- |
| `PI_NETWORK` | `testnet` | `mainnet` | The Pi network a payment must come from |
| `PRICE_PI` | `1` | `1` | Price of one language for one hour. The Mainnet price is not final |
| `ROOM_MINUTES` | `10` | `60` | Speaking time per room |
| `MAX_LISTENERS` | `10` | `50` | Readers per room |
| `DAILY_MINUTES` | `120` | `60` | Speaking time per day for the whole app |
| `PERSON_MINUTES` | `20` | `30` | Speaking time per day for one Pi account |
| `ROOMS_PER_DAY` | `100` | `100` | Rooms per day for the whole app |
| `MODELS` | three models | three models | Translation models, tried in turn |
| `SHARE_URL` | PiNet address | PiNet address | Base of the share link and QR code |

## HTTP and WebSocket reference

| Route | Sign-in | Purpose |
| --- | --- | --- |
| `GET /api/config` | No | Price, network and whether payments are on |
| `POST /api/rooms` | Pi | Creates a room and returns its code and the speaker's key |
| `GET /ws/:code?role=listener&lang=fr` | No | Follows a room |
| `GET /ws/:code?role=host&key=…` | Speaker's key | Speaks in a room |
| `POST /api/pi/ready` | Pi | Asks whether a language can be opened, and whether the person has a free unlock |
| `POST /api/pi/approve` | Pi | Checks and approves a payment |
| `POST /api/pi/complete` | No | Finishes a payment that Pi itself confirms, for the person who made it |
| `POST /api/pi/credit` | Pi | Uses a free unlock |
| `GET /validation-key.txt` | No | Proves ownership of the address to Pi |

Requests from other websites are refused.

## Development and validation

| Command, from `app/` | Purpose |
| --- | --- |
| `npm test` | Checks the payment rules, sentence splitting and translation replies |
| `npm run dev` | Runs the app on your computer |
| `node test/live.mjs speech.raw` | Plays a recording into a real room and prints what readers get. Needs `npm run dev` and both service keys, and uses a little credit |

`speech.raw` is 16-bit mono sound at 16 kHz without a header.

## Deployment

Testnet and Mainnet are two separate Workers with separate storage. Each needs its own Pi app, web address and secrets.

```sh
cd app

# Testnet
npx wrangler deploy
npx wrangler secret put ELEVENLABS_API_KEY
npx wrangler secret put AI_GATEWAY_KEY
npx wrangler secret put PI_NETWORK_API_KEY
npx wrangler secret put VALIDATION_KEY

# Mainnet: the same commands with this added
npx wrangler deploy -c wrangler.live.jsonc
```

Change `name` and `SHARE_URL` in both settings files to your own before you deploy.

## Repository structure

```text
one-mic/
├── app/
│   ├── public/
│   │   ├── index.html        Home, speaker and reader screens
│   │   ├── app.js            Screens, Pi sign-in and payment, reconnecting
│   │   ├── langs.js          The language list, shared by the phone and the server
│   │   ├── silk.js           The satin ribbon in 3D
│   │   ├── ribbon.js         The flat ribbon for phones without WebGL 2
│   │   ├── sample.js         Speech and translations for the sample room
│   │   ├── mic.js            Turns microphone sound into 16 kHz pieces
│   │   ├── privacy.html      Privacy page
│   │   ├── terms.html        Terms of use
│   │   └── font/             Fonts and their licences
│   ├── src/
│   │   ├── index.js          Routes and Pi sign-in checks
│   │   ├── room.js           One room, from sound to translated sentences
│   │   ├── text.js           Sentence splitting and reply checks
│   │   ├── translate.js      Translation requests and model turns
│   │   ├── pay.js            Payment rules and the Pi Platform client
│   │   ├── till.js           Payment records and free unlocks
│   │   └── meter.js          Daily limits
│   ├── test/                 Automated tests and one live test
│   ├── wrangler.jsonc        Testnet settings
│   └── wrangler.live.jsonc   Mainnet settings
├── media/                    Pictures for this page
└── LICENSE
```

## Data handling

- **Sound** goes to ElevenLabs to become text. One Mic does not save it.
- **Sentences** go through Vercel AI Gateway to Google or OpenAI models for translation.
- **Room text** is set to be deleted 24 hours after the room ends.
- **Payment records** keep the Pi username, app user ID, room, language and transaction number.
- **Readers** join without signing in. The room sees a count, not names.

Read the full [privacy page](https://one-mic.deadletter.workers.dev/privacy) and [terms](https://one-mic.deadletter.workers.dev/terms).

## Known limits

- The speaker picks one language per room and cannot switch after the first sentence. Mixing languages in one talk is not supported.
- One Pi account can speak for 30 minutes a day, and the whole Mainnet app for 60.
- **The test version is a short trial.** A room there lasts 10 minutes with up to 10 readers, and one account can speak for 20 minutes a day. Real meetings belong on Mainnet.
- The strongest swear words are hidden in English, Spanish, French, Portuguese, German and Italian speech. Other languages have no filter.
- A room has up to 50 readers and 5 open languages.
- Captions and translations are automatic and can be wrong.
- Pi payments cannot be sent back, so a payment that arrives too late becomes a free unlock.

## Contributing

1. Create a branch for your change.
2. Keep every payment decision on the server, based on Pi's own answer.
3. Add tests for changes to payments, sentences or translation replies.
4. Run `npm test` before you open a pull request.
5. Keep keys, recordings and `.dev.vars` out of the repository.

## License

One Mic is released under the [MIT License](LICENSE).

Copyright © 2026 One Mic contributors.

## Third-party notices

- [Geom](app/public/font/LICENSE-geom.txt) and [Geist Mono](app/public/font/LICENSE-geist-mono.txt), under the SIL Open Font License.
- [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase, MIT licence. "QR Code" is a registered trademark of DENSO WAVE INCORPORATED.
- One Mic is an independent project. Pi Network does not run or endorse it.
