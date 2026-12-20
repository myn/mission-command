# Mission Command

Get one next move after a project task. Ask it to run a wave when you want it to take the work on.

## First five minutes

1. Extract the archive. Put the entire `mission-command` folder in `~/.codex/skills/` (or your custom `$CODEX_HOME/skills/`). For one repository only, use `.agents/skills/` in the repository instead. Check that the next file down is `mission-command/SKILL.md`.
2. For automatic handoffs, append the contents of [handoff.md](handoff.md) once to the matching global `~/.codex/AGENTS.md` or the repository's `AGENTS.md`. Keep existing instructions. Without that paragraph, use the skill on demand.
3. For GitHub, install Node.js 20+ and GitHub CLI. Run `gh auth status` and `gh repo view` from the checkout. The helper uses your existing access. It makes read-only queries and saves no issue cache. The agent sees issue data, so use an environment approved for the repository.
4. Start a fresh Codex session. Send `$mission-command`. The text alias `/mission-command` works when the client forwards it as a prompt. Use the dollar spelling if your client reserves slash commands.
5. For Matt Pocock workflows, enable the Matt Pocock plugin and configure its issue tracker and triage labels. Otherwise, expect plain-language actions. For local files or another tracker, document where tickets live and how to read status, parents and blockers in the project's agent instructions.

## What to type

| Prompt | Result |
| --- | --- |
| `$mission-command` | Read the current plan and backlog. Recommend one next step. |
| `/mission-command #42 under roadmap #10` | Resolve the active order against the state of #42 and its dependencies. |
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

From a checkout, run these in PowerShell. For a POSIX shell use `skill="$HOME/.codex/skills/mission-command"` on the first line. Adjust the location for a project install.

```powershell
$skill = "$HOME/.codex/skills/mission-command"
node --test "$skill/scripts/backlog.test.mjs"
node "$skill/scripts/backlog.mjs" --verify
```

The offline tests cover real scheduling hazards including cycles, ambiguous blockers and misleading references. The live check compares GitHub GraphQL against REST for every open issue ID, open blocker count and child completion count. Check the repository name. For a different target append `OWNER/REPO`. A failure or changed backlog requires investigation before dispatch. If permissions are incomplete, check `gh auth status` and the target repository. Recheck a changing queue once it settles.

**Check a real recommendation.** Pick a known blocked ticket. Run `gh api repos/OWNER/REPO/issues/N/dependencies/blocked_by --paginate` and read the ticket and roadmap comments. Ask for a brief on that ticket. Expect the eligible prerequisite or a way to unblock it. The API comparison cannot prove intent, priority, resource conflicts or semantic correctness.

**Try a safe parallel drill.** In a disposable project with a local tracker, mark two separate read-only reports #1 and #2 ready. Make #3 depend on both and mark #4 human-only. Ask for the first ready wave only. Expect two verified reports, no work on #3 or #4, and #3 as the handoff if both passed. Check worker activity for actual overlap. On a host without delegation expect a serial run with an explanation. Try a normal project question in a fresh session to check automatic handoffs.

## Operational limits

The helper reads open GitHub issues across pages. It flags incomplete relationship lists, assignments, uncertain text and nonstandard labels for review. “Sole open edge” counts known graph edges only. A candidate still needs a check against comments, other workers and delivery evidence. Private dependencies may be invisible to both APIs. A hold in a roadmap can outweigh a ready label.

Automatic handoffs are agent instructions, so explicit format constraints or host behavior can suppress them. There is no background watcher. To disable them, remove just the Mission Command paragraph from the relevant instructions. Remove the skill folder to uninstall.
