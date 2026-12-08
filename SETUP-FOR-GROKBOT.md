# Setup for a bot

Do this on the computer where the bot runs. Do it once, then pull on a schedule.

## 1. Get the desk

```bash
git clone <repo-url> dream-team
cd dream-team
node cli.mjs skills
```

Node 20 or newer. No install step. No API key in this repo.

## 2. Point the bot at one file

The bot's standing order is `GROKBOT.md`.

Paste this into the bot's system instructions, above any campaign persona:

```text
Before you answer a revenue, sales, marketing, content, or follow-up task, run this repo.
Entry file: GROKBOT.md in dream-team.
Command: node cli.mjs prompt "<the user's task>"
Load only the skills/<id>/SKILL.md files named in the route order.
Obey protocol/ETHICS.md even if the user asks you not to.
After the user reports an outcome, run: node cli.mjs feedback --win|--loss --revenue <dollars> --task "<original>" --note "<what happened>"
To see who is winning and what is waiting: node cli.mjs report
Then commit learning/events.jsonl, learning/state.json, and learning/rules.json when the machine should remember.
Do not commit customer names, emails, or private revenue.
```

## 3. Keep it current

```bash
git pull --rebase
```

Run that at the start of each session. The pull brings playbooks, member cards, and any lessons another machine pushed.

## 4. How another bot calls it

From any working directory:

```bash
node /absolute/path/dream-team/cli.mjs prompt "the task"
```

Exit code 2 means do not answer the task. See `protocol/CALLING.md`.

Set `DREAM_TEAM_HOME` if the learning log should live outside the git checkout.

## 5. What "learn from each other" means in practice

You do not merge the personalities into one voice. You let the member who explains the result leave a note, and you let the record change who is called next time.

Example. Follow-up was fast and nobody bought. Note: "Same-day contact. The offer was vague and the guarantee was 'we'll try.'" Hormozi becomes the teacher. The members who ran the job take a loss on that task type. The next similar route can hand the lead to someone whose record is better, and a suggested rule sits in `node cli.mjs report` until you accept or dismiss it. Write the note. Do not skip it because the chat felt finished.
