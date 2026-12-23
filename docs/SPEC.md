# Version 1: one race, 1 to 4 phones

*Built and live. Version 2 adds [SPEC-2.md](SPEC-2.md), which wins where the two differ.*

## The idea
Friends each open the game on their own phone and ride in the **same race at the same time**. Every phone is a complete game: its own 3D view from behind its own horse, and its own controls. There is no shared screen, app install, account or payment.

## Decided
| Decision | Why |
|---|---|
| Phones only. The big PC screen waits for a later version | The prototype worked well on a phone by itself |
| Arcade look only | Every playtester preferred it |
| Race rules exactly as in `prototype/race.js` | Playtested, and good enough for a first version |
| No rhythm tapping. Effort is set and stays set | Tapping was tried and felt repetitive |
| AI horses fill the field to ten | Four people cannot make a crowd, and traffic is the game |
| English and Traditional Chinese, chosen on the first visit | Added after version 1. Terms are in `docs/GLOSSARY.md` |
| Stamina is never secret | You should be able to see a friend tiring |

## What the player does
0. **First visit.** Choose 繁體中文 or English and enter a name, once. A Chinese phone is offered Chinese first. The home screen has a switch for later. Riders in one race may use different languages.
1. **Home.** Enter a name (up to 12 characters, remembered on the phone). Then *Create a race*, *Join a race* (four-letter code) or *Ride alone*.
2. **Lobby.** Shows the code in large letters, a QR code, a *Copy link* button and up to four riders with name, colour, chosen style and ready state. Opening the link goes straight to this lobby. Each rider picks Leader, Stalker or Closer; two riders may pick the same. The host starts when everyone is ready. A fifth person is told the race is full.
3. **Countdown.** The gates are drawn at random. The entry list shows all ten horses and their styles for four seconds, because reading the field is part of the strategy. Then 3, 2, 1.
4. **Race.** About 63 seconds.
5. **Result.** Finishing order with times and riders' names highlighted, plus the prototype's one-line riding tip for each player. *Race again* returns everyone to the lobby with the same code.

*Ride alone* is the same game run entirely on the phone. It works without a connection once the page has loaded.

## On screen during the race
Keep the prototype's layout and controls in portrait and landscape (`docs/reference/`): place, metres to go, pack radar, the horse's speech bubble, Stamina, Heart, left and right, the four-step effort slider, and Whip with its remaining count. Remove the look and player-count switches. Add:
- A small name tag in the rider's colour above each friend's horse, and the same colour on the radar.
- A compact strip listing each friend's place and stamina.
- A clear mark on your own horse on the radar.

## Rules in brief
`race.js` is the source of truth. 1000 m with one left-hand bend; the sprint point is 350 m from home.
- **Effort:** Rein in, Settle, Press, Drive. Cost rises steeply with speed and is lower behind another horse.
- **Heart** fills while the horse is where its style is happy, and is burned by Drive after the sprint point.
- **Whip:** three. Using one before the sprint point costs stamina and Heart.
- **Room:** horses block, bump and drift wide if taken too fast through the bend.

**Field:** people first, then AI horses so that the ten are as close as possible to 3 Leaders, 4 Stalkers and 3 Closers. That mix tested as balanced; a lone Leader wins too often. Every person gets the same small riding bonus already in the rules.

## How phones share a race
`spike/` is a tested starting point.
- **The server runs the race** in one Durable Object per code: 30 steps a second, 15 updates a second. Phones send intentions only (steer, effort, whip), never positions.
- **Each phone predicts:** it replays the same rules forward from the last update by the round-trip time, so controls respond immediately, then eases away any difference.
- **AI runs on the server only.**
- The page and the server share one web address, over HTTPS and WebSocket. Phones may be on the same Wi-Fi or anywhere.

**Measured in the spike**, four phones, one-way delay of 60 to 90 ms: identical results on all four; own horse within 0.3 m of the server 99% of the time; rivals within 0.5 m; about 9 KB a second per phone.

## When things go wrong
- **A phone drops, locks or switches app:** the AI takes over that horse within 2 seconds. If the phone returns during the race it gets its horse back. The race never pauses.
- **The host leaves:** the next rider becomes host.
- **Late arrival during a race:** waits in the lobby and sees that a race is running.
- **The server cannot be reached:** say so plainly, and offer *Ride alone*.
- **Bad input:** ignore malformed, oversized or too frequent messages. Show names as text, never as HTML.
- **Everyone has left:** the room stops its timer and forgets the race.

## Phone behaviour
- Current iPhone Safari first, then Android Chrome. Portrait and landscape, respecting the notch and home bar.
- No accidental zoom, scroll, text selection or long-press menu. Two thumbs work at once.
- Keep the screen awake during a race where the browser allows it.
- Lower the picture quality automatically if frames are slow, as the prototype does.
- Budget per frame: no more than 160 draw calls and 1.2 million triangles on the home straight, the level the playtested prototype runs at.

## Not in version 1
The PC big screen, the Toy and Comic looks, new mechanics or courses, sound and music, progression, accounts, leaderboards, chat, strangers matching, app stores. Leave room for a later "big screen" that joins a room and only watches, but do not build it.
