# Set up the desk where the bot runs

```bash
git clone https://github.com/benschwen/grokbot-dream-team.git
cd grokbot-dream-team
npm run docs:check
node cli.mjs member check
node cli.mjs members
node cli.mjs playbooks
node cli.mjs prompt "Write a follow-up email"
```

Use Node 20 or newer. Set the bot's standing instructions to [GROKBOT.md](GROKBOT.md) and give it the absolute path to `cli.mjs`. Pass each task as a single process argument. Load the skills from the same checkout that produced the brief.

Run `git pull --ff-only` outside the per-request command to refresh playbooks and published learning. The default data home is `~/.dream-team` for the account running the bot. Set `DREAM_TEAM_HOME` to choose a private path. A separate machine can run the desk from its own clone and import published learning. Sharing live outcomes across hosts requires a shared storage service or a hosted desk endpoint.

After a pull, run `npm run docs:check` and `node cli.mjs member check` on that host. The latter validates the roster and refreshes the local semantic index. A Git merge does not update a separate clone, deploy the [hosted demo](demo/PRODUCT.md) or install a scheduler.

To check guest coverage, run `node cli.mjs route "DOAC with Chris Koerner and Daniel Priestley" --explain`. Bartlett should open the interview with both guests included. The [weekly Diary scan](research/diary.md) uses public network access and the [daily publication workflow](protocol/DAILY.md) requires GitHub access. Neither is required for local routing.

For a bot without shell access, [entry/SYSTEM.md](entry/SYSTEM.md) provides the standing instructions. It has no access to the runtime router or live record.
