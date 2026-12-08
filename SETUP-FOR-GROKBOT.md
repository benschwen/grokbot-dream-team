# Set up the desk where the bot runs

```bash
git clone https://github.com/benschwen/grokbot-dream-team.git
cd grokbot-dream-team
node cli.mjs members
node cli.mjs prompt "Write a follow-up email"
```

Use Node 20 or newer. Set the bot's standing instructions to [GROKBOT.md](GROKBOT.md) and give it the absolute path to `cli.mjs`. Pass each task as a single process argument. Load the skills from the same checkout that produced the brief.

Run `git pull --ff-only` outside the per-request command to refresh playbooks and published learning. The default data home is `~/.dream-team` for the account running the bot. Set `DREAM_TEAM_HOME` to choose a private path. A separate machine can run the desk from its own clone and import published learning. Sharing live outcomes across hosts requires a shared storage service or a hosted desk endpoint.

For a bot without shell access, [entry/SYSTEM.md](entry/SYSTEM.md) provides the standing instructions. It has no access to the runtime router or live record.
