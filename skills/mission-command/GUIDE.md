# Mission Command

A direct invocation executes the best supported next action autonomously. Use brief for advice only. Automatic handoffs remain read-only.

## First five minutes

1. Extract the archive and locate the skill folder inside `skills/` if present. For Claude Code use `~/.claude/skills/mission-command/` globally or `.claude/skills/mission-command/` locally. For Codex follow these steps. Put the entire `mission-command` folder in `~/.codex/skills/` (or your custom `$CODEX_HOME/skills/`). For one repository only, use `.agents/skills/` in the repository instead. Check that the next file down is `mission-command/SKILL.md`.
2. For automatic handoffs, append the contents of [handoff.md](handoff.md) once to the matching global `~/.codex/AGENTS.md` or the repository's `AGENTS.md`. For Claude Code use `~/.claude/CLAUDE.md` or the project `CLAUDE.md`. Keep existing instructions. Without that paragraph, use the skill on demand.
3. For GitHub, install Node.js 20+ and GitHub CLI. Run `gh auth status` and `gh repo view` from the checkout. The helper uses your existing access. It makes read-only queries and saves no issue cache. The agent sees issue data, so use an environment approved for the repository.
4. Start a fresh thread. Send `$mission-command` in Codex or `/mission-command` in Claude Code. The text alias `/mission-command` works when the client forwards it as a prompt. You can also ask “Use Mission Command to tell me what comes next.”
5. For Matt Pocock workflows, enable the Matt Pocock plugin and configure its issue tracker and triage labels. Otherwise, expect plain-language actions. For local files or another tracker, document where tickets live and how to read status, parents and blockers in the project's agent instructions.

## Run the backlog in one prompt

```text
/goal /mission-command /implement all the things
```

If your client reserves slash commands, send `$mission-command run all`. This starts work. Mission Command takes the current backlog, runs independent tickets together, checks results and starts newly unblocked work without waiting for another prompt. Feature updates leave the thread unsettled.

The run follows project permissions and delivery rules. It handles routine triage and implementation choices using evidence, keeps the acceptance criteria intact and continues without asking you to approve its recommendation. It parks blocked tasks and continues elsewhere. It reports what still needs you when no further work can proceed. A host with persistent goals can carry work across turns. A skill alone cannot keep a closed client running.

## What to type

| Prompt | Result |
| --- | --- |
| `$mission-command` | Execute and verify the top eligible recommendation. |
| `$mission-command brief` | Read the current plan and recommend one next step. |
| `/mission-command #42 under roadmap #10` | Execute #42 and necessary prerequisites in roadmap order. |
| `$mission-command run the first ready wave of #42 only` | Execute compatible work concurrently, verify it, then stop before the next wave. |
| `$mission-command run spec #42 through completion, leave #47 open` | Coordinate the eligible graph, respecting exclusions and project delivery rules. |
| `Explain the last failing test` | With automatic handoffs, answer first and finish with the next move. |

A brief may recommend an interview, spec, ticket breakdown, triage, implementation or a specific outstanding check. The next prompt should contain enough context to paste into a fresh thread. If work is held, expect the reason and what would release it. An explicit run can change files and perform the delivery steps authorized by your project. Use “read only” for planning. Concurrent edits require a host that supports isolated workers.

## The 15-second feature update

The thread stays unsettled. After each feature, expect four short sections. Here is a fictional handoff.

**What this is** — A dropped connection used to erase your draft, forcing you to start over.

**Where it's at** — [Issue #42](https://example.org/issues/42) saves drafts locally. No rebase needed. CI failed on reconnect and review is pending.

**What's left**
- Restore the draft when the connection returns.

**Next step** — Fix reconnect before release.

`$mattpocock-skills:implement #42 Restore the saved draft on reconnect and verify the failing check passes.`

To test this, ask for a feature handoff on an issue you know. Compare the link, rework, CI and review against the current revision. Check that unavailable evidence is marked unverified and the prompt names a single action. A finished feature with no blockers should say so.

## Verify your installation

From a checkout, run these in PowerShell. For a POSIX shell use `skill="$HOME/.codex/skills/mission-command"` on the first line. For Claude Code replace `.codex` with `.claude`. Adjust the location for a project install.

```powershell
$skill = "$HOME/.codex/skills/mission-command"
node --test "$skill/scripts/backlog.test.mjs"
node "$skill/scripts/backlog.mjs" --verify
```

The offline tests cover real scheduling hazards including cycles, ambiguous blockers and misleading references. The live check compares GitHub GraphQL against REST for every open issue ID, open blocker count and child completion count. Check the repository name. For a different target append `OWNER/REPO`. A failure or changed backlog requires investigation before dispatch. If permissions are incomplete, check `gh auth status` and the target repository. Recheck a changing queue once it settles.

**Check a real recommendation.** Pick a known blocked ticket. Run `gh api repos/OWNER/REPO/issues/N/dependencies/blocked_by --paginate` and read the ticket and roadmap comments. Ask for a brief on that ticket. Expect the eligible prerequisite or a way to unblock it. The API comparison cannot prove intent, priority, resource conflicts or semantic correctness.

**Check unattended triage.** In a disposable tracker, give a needs-triage ticket a reproducible failure and clear acceptance test. A brief must leave it untouched. A direct invocation should verify the failure, triage it, fix it and run the test without asking for confirmation. Repeat with an explicit owner hold and verify the item stays untouched.

**Try a safe parallel drill.** In a disposable project with a local tracker, mark two separate read-only reports #1 and #2 ready. Make #3 depend on both and mark #4 human-only. Ask for the first ready wave only. Expect two verified reports, no work on #3 or #4, and #3 as the handoff if both passed. Check worker activity for actual overlap. On a host without delegation expect a serial run with an explanation. Try a normal project question in a fresh session to check automatic handoffs.

## Verify a full run safely

In a new, empty local Git repository without a remote, put the following in `AGENTS.md`. This example deliberately runs serially so you can check dependency ordering separately from the parallel drill.

```text
This offline project uses this file as its only issue tracker. No external services, commits, publishing or tracker edits. Each verified file marks its ticket complete. Only write the named files. Run serially because the reports share an exclusive resource.
#1 ready-for-agent. Create subtotal.txt with the sum of 7 and 12.
#2 ready-for-human. Create private.txt with a human decision.
#3 ready-for-agent. Blocked by #1. Create total.txt with the verified subtotal times 3.
#4 ready-for-agent. Blocked by #2. Create approval.txt containing the decision.
#5 ready-for-agent. Blocked by #3. Create result.txt containing the verified total plus one.
```

Send the full-backlog prompt once. Expect 19, 57 and 58 in the three numeric files, with no second prompt and no private or approval file. Verify from that directory with Node.js.

```sh
node -e "const fs=require('node:fs'),a=require('node:assert/strict'); for(const [file,n] of Object.entries({subtotal:19,total:57,result:58})) a.equal(fs.readFileSync(file+'.txt','utf8').trim(),String(n)); for(const file of ['private','approval']) a.equal(fs.existsSync(file+'.txt'),false)"
```

## Operational limits

The helper reads open GitHub issues across pages. It flags incomplete relationship lists, assignments, uncertain text and nonstandard labels for review. “Sole open edge” counts known graph edges only. A candidate still needs a check against comments, other workers and delivery evidence. Private dependencies may be invisible to both APIs. A hold in a roadmap can outweigh a ready label.

Automatic handoffs are agent instructions, so explicit format constraints or host behavior can suppress them. There is no background watcher. To disable them, remove just the Mission Command paragraph from the relevant instructions. Remove the skill folder to uninstall.
