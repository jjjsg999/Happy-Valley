# The full set: recording the Cantonese caller

For Claude Code on the owner's Windows laptop, in the folder of the voice trials (`race-voice`). The voice is chosen, the owner has accepted names that are joined to a sentence, and this makes everything the game needs. Read `round2\voice.json` and `round2\REPORT-2.md` first: the programs and settings there are the starting point.

**714 clips, not 1,500.** `voice/clips.json` in this repository is the exact list. It was made from the game's own script and checked on 56,411 sentences from simulated races: with these clips the caller can say every one of them.

## Rules
Those of `docs/VOICE-TRIAL.md` still hold: work only in this folder, no Windows settings, free tools, no real person's voice, push nothing to GitHub, never say how something sounds. Also:
- **The files of the first two trials stay as they are.** Everything new goes in `full\`.
- **Private names stay private.** `our-names.txt`, if it is there, holds names of real people. Never write one of them in a report, a page title, a file name or a message, and keep their clips in `full\private\`, apart from everything else.
- **It must survive being stopped.** The recording is one program that runs by itself, saves each finished clip at once, keeps its place in `full\state.json`, and skips what is done when it is started again. Do not sit and watch it: look every 30 minutes at most, so that the usage limit is not spent on waiting.

## Decided
- **Voice:** `round2\anchor.wav`, for every clip, never a copy of a copy. Same-person limit 0.587, `cfg_value` 2.0, 10 steps.
- **Way of copying** (the owner's choice): **calm** clips in way Y, **lively** clips (building and shouting) in way X. If a clip does not pass after four tries, make up to four in the other way and keep the best of all. 「開閘喇！」 takes the clip that passed in round two, `clips\Y_03.mp3`, or its original if that is still there.
- **Four tries, not twelve.** Then keep the best one, note it in `full\doubtful.json`, and go on. The owner will judge those by ear.
- **What counts as wrong words.** The recogniser misheard "Ben" and 錦鯉 in clips that the owner accepted, so it is the recogniser that is wrong there. Compare by sound and not by character: turn both into Jyutping without tones (for example with `ToJyutping` or `pycantonese`). Names in Latin letters are not compared at all, only the words around them. Before starting, run this new check over the clips of round two, and write down how many of them pass.
- **Speed.** Line up the pace, so that joined pieces do not change speed in mid-sentence: about 7 characters a second for calm, 8.5 for lively. Speed a clip up by 1.35 times at most, never slow one down. The pieces that belong to `welcome` (those with 日馬 or 夜馬, 第…場 and 決賽) stay at ordinary speed, 4.5 to 5, as the owner asked.

## Steps
1. **Fetch** `voice/clips.json` and `voice/races.json` from the `voice` branch:
   `https://raw.githubusercontent.com/jjjsg999/Happy-Valley/voice/voice/clips.json` and `.../races.json`. Do not change them.
   - `pieces`: a piece of a sentence. `text` is what the clip says, `mood` is calm or lively, `in` is a whole sentence with the piece in it. Without `in`, the text is a whole sentence itself.
   - `names`: each is recorded twice, `<id>-c` calm and `<id>-x` lively.
2. **Choose how to record short pieces.** Names and pieces of up to three characters come out badly when they are said alone (0 of 8 in round two). Compare two ways on twelve pieces, among them c001, c002, c011, c013, x016 and x022, and four names in both moods:
   - **alone**, as in round two;
   - **cut from a sentence**: say the whole `in` sentence, find where the piece begins and ends (word times from the recogniser, then the quietest point near them), and cut there. For a name use 「_帶頭，電車伯第二。」 for calm and 「_衝上嚟喇！」 for lively.

   Check a short piece **inside a joined sentence**, never on its own. Take whichever passes more often for the time it takes. One sentence may give several pieces at once: use that, it saves hours.
3. **Clean every clip.** No silence over 0.02 s at either end, 5 ms of fade, no clicks, no clipping. The same loudness for all clips of a mood, measured on the voiced part.
4. **The first race first.** Record the clips marked `first` (115), then make `full\listen3.html` with the first race of `races.json`, and tell the owner that it is ready. **Do not wait for an answer:** go on recording.
   - Put a race together as the game will: the clips of a sentence one after another, 0 to 0.02 s apart, 0.06 s where `rests` is 1, and `gap` seconds of quiet before each sentence. Mix it into one file.
   - A button for the whole race, and under it every sentence with its words, a small play button and a tick box **sounds wrong**. A button **Copy the list** puts the ticked sentences and their clip ids on the clipboard, for the owner to paste into the chat where the game is built.
   - A switch for a soft crowd behind the voice, made from filtered noise, on at first: the game has one too.
5. **Then the rest**, in this order: pieces by `uses`, most used first; rivals' and horses' names; private names, if `our-names.txt` is there (one name on each line, both moods, ids `p00-c`, `p00-x` and so on); common names; last the pieces with `uses` 0.
6. **Add the other two races** to `listen3.html` when their clips are there, and a last section with every clip in `doubtful.json`, each inside a short sentence, with the same tick box.
7. **The packs.** Keep the clean originals as WAV in `full\wav\`. Make Opus copies (Ogg, mono, 48 kHz, 64 kbit/s) and:
   - `full\caller-pack.zip`: `index.json` (id, text, mood, seconds, whether it passed) and the clips, named by id. **No private names in it.** Look inside and make sure.
   - `full\private\our-names-pack.zip`: the same for the private names, if there are any, with the names in its `index.json`.
8. **`REPORT-3.md`**: clips made, passed and doubtful, for each mood and way; which way of recording short pieces won; tries for each clip; hours taken; sizes. No private names.

## Stop early
If the first race cannot be put together, if after 100 clips fewer than half pass within four tries, or if the time left comes to more than 24 hours at the measured pace. Say why in `REPORT-3.md`, with what is done so far on the page.

## At the end
Tell the owner in four sentences: how to open `listen3.html`, how many clips are doubtful, where `caller-pack.zip` is, and to paste the list of what sounds wrong into the chat where the game is built.
