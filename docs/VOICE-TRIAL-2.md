# Voice trial, round two: the voice of clip 10

For Claude Code on the owner's Windows laptop, in the folder of the first trial. That trial followed `VOICE-TRIAL.md` in this repository. All its **Rules** hold here too: work only in this folder, no Windows settings, free tools, invented voices only, push nothing, and never say how something sounds.

## What the owner heard (25 December 2026)
- Voice A, **clip 10** (「Ann！Ben！鬥到盡呀！過終點！嘩，爭好少呀！」) is the voice he wants: the classic television race caller.
- Clips 1 to 9 of voice A sound like a different person.
- 「沙田日馬，草地一千六百米。」 may be slower: ordinary speaking speed.
- Voices B and C are acceptable.

So the task is: **every line in the voice of A's clip 10**, calm ones as well.

## Steps
1. **Find out how clip 10 was made.** Read `REPORT.md`, `voices.json` and the scripts: its words in brackets, seed, reference clip, settings, and whether it was sped up. Say in `REPORT-2.md` what was different from clips 1 to 9. Keep every file of the first trial as it is. New files go in `round2\`.
2. **The anchor.** Take clip 10 as the model made it, before any speeding up or loudness change. If that file is gone, make it again with the same seed and settings, and if that does not give the same clip, use the finished one. Save it as `round2\anchor.wav` with its exact words. **Every new clip is copied from this file, never from another copy**, or the voice drifts a little each time.
3. **A yardstick for "the same person".** Install a free speaker-recognition model in the folder's own Python (for example SpeechBrain's ECAPA, or CAM++). Compare each clip with the anchor. For scale, write down the score between the two halves of the anchor, the scores of the old clips A1 to A9, and those of B and C. A new clip must score clearly nearer to the anchor's own halves than A1 to A9 do. Shouting and calm speech of one person always differ somewhat: set the limit from what you measure, and write it down.
4. **Two ways of copying.** Try both on lines 1, 5 and 9 first, with several seeds each:
   - **X**: `reference_wav_path` = the anchor, with a few words in brackets for the mood. VoxCPM calls it controllable cloning.
   - **Y**: `reference_wav_path` and `prompt_wav_path` = the anchor, with `prompt_text` = its exact words. VoxCPM calls it ultimate cloning: closest to the voice, but the mood may stay at a shout.

   If neither gives a calm line that is still the same person, make a calm clip with X that passes the yardstick, and use it as a second reference for the calm lines only. Compare the results with the first anchor, not with the second one.
5. **The lines.** The same ten as in the first trial, and three more from the game's present script:

   | | Mood | Line |
   |---|---|---|
   | 11 | calm | 睇返成個形勢，Ann 帶頭，Ben 第二，梅姨第三。 |
   | 12 | calm | 跟住落嚟係電車伯，錦鯉船長，點心博士。 |
   | 13 | building | Ann 第四，離頭馬三個馬位。 |

   - **Line 1 at ordinary speaking speed:** 4.5 to 5 Chinese characters a second, not sped up.
   - All other lines at the speeds of the first trial, which the owner did not object to. Calm about 8 characters a second, shouting 9 to 10, sped up by 1.35 times at most. Speed it up only after comparing it with the anchor.
   - Up to 12 tries for a line. Of the tries with the right words, in Cantonese, keep the one nearest to the anchor.
6. **Names, joined.** The same four sentences as in the first trial, in the new voice, in one piece and joined from two clips. The names in both moods, calm and shouting.
7. **The same checks as before** for every clip: Cantonese and not Mandarin, the right words, no silence at the ends, no clipping, even loudness.
8. **`listen2.html`**, opened with a double click, no internet needed. At the top, a button for the anchor: *This is the voice you chose*. Then a big button that plays all lines in race order (1, 2, 3, 4, 11, 12, 5, 6, 13, 7, 8, 9, 10) with 0.2 s between them, and a small button for each line, beside a button for the old clip A of the same line. If X and Y both passed, show both sets, each with its own big button. Then the names, in one piece and joined.
   At the bottom, three questions: *Is it the same person all the way through? Is line 1 slow enough? Do the joined names sound right?*
9. **`REPORT-2.md`**: how clip 10 was made, the yardstick with all its scores, which way won for which mood, the exact settings to make any new line in this voice, the speeds reached, what failed, the time per finished clip including the tries that were thrown away, and how long 1,500 finished clips of about two seconds would take on this laptop.
10. **`voice.json`**: everything a later build needs to go on in this voice without asking: the anchor and its words, the way of copying for each mood, the words in brackets, `cfg_value`, steps, speeds, and the limit of the yardstick.

## If it cannot be done
If fewer than eleven of the thirteen lines pass the yardstick after a serious try of X, Y and the second reference, say so in `REPORT-2.md`. Then make the thirteen lines in voice B as well, line 1 at ordinary speed, and put both on the page. The owner finds B acceptable.

## At the end
Tell the owner in four sentences: how to open `listen2.html`, how many lines passed, how long the full set would take on this laptop, and to answer the three questions in the chat where the game is being built. Do not start the full set.
