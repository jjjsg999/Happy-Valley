# Voice trial: can a computer-made voice call a race?

For Claude Code on the owner's Windows laptop. It makes ten lines in three voices, and a page to listen to them. **The owner decides by ear.** Nothing here changes the game.

## Rules
- Work only in the folder you were started in. Everything goes in it: Python, packages, the model, the sound. Deleting the folder must remove all of it. Before you start, check that it is empty or holds only this trial.
- Do not ask for administrator rights. Do not change Windows settings, drivers, or the Python and packages that are already there.
- Free tools only: no account, no key, no paid service. Push nothing to GitHub.
- **Invented voices only.** Make each voice from a written description. Never copy a real person: do not download or use a recording of a race caller, or of anybody else.
- Never say that something sounds good, natural or exciting. You cannot hear it. Report what you measured.
- Say in one plain sentence what you are doing at each step. The owner is watching and does not program.

## Steps
1. **Look at the machine.** Graphics card and its memory (`nvidia-smi`, else `Get-CimInstance Win32_VideoController`), memory, free disk space, whether it runs on mains power. There must be 25 GB free. If it is on battery, ask for the charger and carry on.
2. **Python of its own.** Get `uv` as a single file into `tools\` (from its GitHub releases), then `uv venv --python 3.12` with `UV_CACHE_DIR` and `UV_PYTHON_INSTALL_DIR` inside the folder. VoxCPM needs Python 3.10 to 3.12.
3. **VoxCPM2** (`openbmb/VoxCPM2`, Apache 2.0, read https://github.com/OpenBMB/VoxCPM first). Set `HF_HOME` inside the folder.
   - NVIDIA card with about 8 GB or more: the matching CUDA build of PyTorch (2.5 or later), then `voxcpm` and `soundfile`.
   - Otherwise: the ordinary build of PyTorch on the processor. If one short line takes more than five minutes, try the smaller weights with `llama.cpp-omni` (its page is linked from VoxCPM's), with Vulkan if the card allows it.
   - `load_denoiser=False`, and no text normaliser: it may rewrite Cantonese. If compiling the model fails on Windows, switch that option off.
   - Make one short line and measure how long it took. **Write the time per line in `REPORT.md` and tell the owner.**
4. **Three voices.** All speak Cantonese as in Hong Kong. Describe them in the brackets before the text, in Chinese, and say 粤语 in the description. Try several seeds, and keep the seed and the words of each in `voices.json`.
   - **A**: a man in his forties, deep and clear, a seasoned race caller who grows louder and faster.
   - **B**: a man in his thirties, bright and very quick, excited from the start.
   - **C**: a woman in her thirties, clear and lively, quick, who gets carried away at the finish.

   Make a calm sentence of 6 to 10 seconds for each. That clip is then the reference (`reference_wav_path`) for all of that voice's lines, so that it stays the same person. Steer each line with a few words in brackets: calm and quick; building up; shouting, very fast.
5. **The ten lines**, for each voice. They are written as Cantonese is spoken. Do not change a word.

   | | Mood | Line |
   |---|---|---|
   | 1 | calm | 沙田日馬，草地一千六百米。 |
   | 2 | building | Ann、Ben，準備好未？ |
   | 3 | shouting | 開閘喇！ |
   | 4 | building | 一出閘，Ann 快放，Ben 跟住上。 |
   | 5 | calm | Ann 帶頭，Ben 第二，梅姨第三，跟住係電車伯、錦鯉船長、點心博士，後面仲有老船錨。 |
   | 6 | calm | Ben 匿喺馬後面，慳緊力。 |
   | 7 | building | 轉入最後一個彎，馬群開始埋堆喇！ |
   | 8 | shouting | 入直路喇！Ann 帶頭，Ben 跟到實！ |
   | 9 | shouting | 最後二百米！Ben 追緊 Ann！Ben 越追越近！ |
   | 10 | shouting | Ann！Ben！鬥到盡呀！過終點！嘩，爭好少呀！ |

   **Speed.** A real caller says about 8 Chinese characters a second when calm and 9 to 10 when shouting. Make up to six tries for each line and keep the fastest that passes the checks. If it is still too slow, speed it up without changing the pitch (`ffmpeg` `atempo`, or `rubberband`), by 1.35 times at most, and note by how much.
6. **Four name tests**, for the voice whose lines passed most easily. In the game a player types a name, so names must be recorded apart and joined to the rest. Make each sentence twice: once in one piece, and once joined from a clip with only the name and a clip with only the rest, with silence trimmed and a gap of at most 0.05 s.
   `Ann 衝上嚟喇！` · `Ben 過頭喇！` · `梅姨守喺第三位，跑得幾舒服。` · `阿明，頂住呀！`
7. **Check every clip** with a speech recogniser that knows Cantonese and can tell it from Mandarin (SenseVoice does; `faster-whisper` large-v3 with `language="yue"` as a second opinion).
   - The language must be Cantonese, not Mandarin. Make it again if not.
   - The words must match, apart from different characters for the same sound and the spelling of names. Make it again if words are missing, added or repeated.
   - No silence over 0.15 s at the start or the end, no clipping, the same loudness for each mood (about −16 LUFS).
   - After 12 failed tries for a line, keep the best one, and mark it on the page as not passed.
8. **`listen.html`**, one page that opens with a double click and needs no internet. For each voice: a big button that plays all ten lines in order with 0.2 s between them, as in a race, and a small button for each line. Then the name tests, in one piece and joined, side by side. Then: *Which one, A, B, C or none? Does the joined name sound right?* MP3 or Opus files in `clips\`.
9. **`REPORT.md`**: the machine, time per line, seconds of sound per minute of work, characters a second for each voice and mood, what the recogniser heard for each line, which clips were sped up, the size of the files, what failed. Then how long 1,500 clips of about two seconds would take on this machine.

## Stop early
Stop, and say why in `REPORT.md`, if there is too little disk space, if the model cannot be made to run after a serious try of both ways, if one line takes more than fifteen minutes, or if none of the three voices can be made to speak Cantonese.

## At the end
Tell the owner in three sentences: how to open `listen.html`, how long the full set would take on this laptop, and to send the choice (A, B, C or none, and whether the joined names sound right) to the chat where the game is being built.
