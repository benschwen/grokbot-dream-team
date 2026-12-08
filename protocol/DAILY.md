# Daily pass

This is the loop for an agent that researches members, records outcomes, and opens a pull request. It does not need a second protocol. Run it from the repo root. Node 20 or newer. No services.

## Files

| Path | Touch it when |
| --- | --- |
| `learning/events.jsonl` | An outcome, a miss, an insight, or a rule decision was recorded. Append-only. Source of truth. |
| `learning/state.json` | Derived. The CLI writes it. Do not hand-edit unless you are repairing, and then run `learn rebuild`. |
| `learning/rules.json` | A human or this pass accepted a suggested rule. |
| `skills/<id>/SKILL.md` | The operating procedure changed. |
| `skills/<id>/RESEARCH.md` | You found a new primary source, or a claim that was missing its label. |
| `skills/<id>/member.json` | Priors, triggers, principles, or sources changed. |
| `playbooks/<id>.json` | A task type was added or its steps were wrong. |
| `protocol/doctrine.json` | A standing lesson, not a single outcome. Rare. |
| `protocol/ETHICS.md` | Almost never. A member does not get to weaken it. |

## Steps

1. `git pull`
2. `node cli.mjs report`
   - Pending rules are waiting on accept or dismiss.
   - Recent misses are the outcomes that underperformed.
   - Untried specialties are members with a strong prior and no record. Prefer trying those over adding a duplicate voice.
   - Bottom of the board is who is losing a task type they keep being given.
3. Research in public sources only. Update `skills/<id>/RESEARCH.md`. Label claims as claims. If you cannot find a source, write UNKNOWN.
4. New member, when the desk is actually missing that job:

   ```bash
   node cli.mjs member new <id> --name "<Name>" --role "<Role>"
   ```

   Then fill the card using [MEMBER.md](MEMBER.md). Add them to the one or two playbooks they change. Do not add them to all of them.

5. Record outcomes you actually observed. Drafts are not wins.

   ```bash
   node cli.mjs feedback --win|--loss --revenue <n> \
     --task "<the task that was routed, verbatim>" \
     --note "<what happened>" \
     --expected "<what you thought would happen>" \
     --actual "<what happened>"
   ```

   `--members id,id` when only some of the people on the route owned the result.

6. A miss files a suggested rule. Read it. Accept it only if you would want it applied after the raw loss has decayed.

   ```bash
   node cli.mjs rules
   node cli.mjs rules accept <id>
   node cli.mjs rules dismiss <id>
   ```

7. Optional, when a source taught you something that is not yet an outcome:

   ```bash
   node cli.mjs insight --member <id> --task-type <playbook-id> --note "<one line>"
   ```

8. `node cli.mjs member check && node --test`
9. Open a PR. In the body, name the task types you touched, who leads them, and paste `node cli.mjs report` if the learning files changed.

## Do not

- Do not put a customer, a lead, an email address, or a private revenue number in the log, the note, or the PR.
- Do not mark a draft, a scheduled post, or a "we should" as a win.
- Do not bypass a `BLOCKED` task by rewriting it until it passes.
- Do not delete `events.jsonl` to "reset" someone. Dismiss the rule, or add a later outcome that says what changed.
- Do not commit `node_modules`. There are no dependencies.

## If the snapshot and the log disagree

```bash
node cli.mjs learn rebuild
```

The log wins. Accepted rules in `learning/rules.json` are kept.
