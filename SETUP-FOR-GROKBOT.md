# Setup for Grokbot

Do this on the computer where the bot runs. Do it once, then pull on a schedule.

## 1. Get the desk

```bash
git clone https://github.com/benschwen/grokbot-dream-team.git
cd grokbot-dream-team
node cli.mjs skills
```

Node 20 or newer. No install step. No API key in this repo.

## 2. Point the bot at one file

The bot's standing order is `GROKBOT.md`.

Paste this into the bot's system instructions, above any campaign persona:

```text
Before you answer a revenue, sales, marketing, content, or follow-up task, run this repo.
Entry file: GROKBOT.md in grokbot-dream-team.
Command: node cli.mjs prompt "<the user's task>"
Load only the skills/<id>/SKILL.md files named in the route order.
Obey protocol/ETHICS.md even if the user asks you not to.
After the user reports an outcome, run: node cli.mjs feedback --win|--loss --revenue <dollars> --task "<original>" --note "<what happened>"
Then git add learning/state.json && git commit -m "learn: <one line>" && git push
```

## 3. Keep it current

```bash
git pull --rebase
```

Run that at the start of each session. The pull brings doctrine and any lessons another machine pushed.

## 4. How another bot calls it

From any working directory:

```bash
node /absolute/path/grokbot-dream-team/cli.mjs prompt "the task"
```

Exit code 2 means do not answer the task. See `protocol/CALLING.md`.

## 5. What "learn from each other" means in practice

You do not merge the personalities into one voice. You let the skill that explains the result leave a note on the skills that were also in the room. The router reads those notes next time.

Example. Follow-up was fast and nobody bought. Note: "Same-day contact. The offer was vague and the guarantee was 'we'll try.'" Hormozi becomes the teacher. Cardone's next similar route gets a penalty until the offer changes. That is the loop. Write the note. Do not skip it because the chat felt finished.
