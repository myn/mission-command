# Mission Command

A skill for Codex and Claude Code that reads your backlog, selects the highest-priority eligible task and carries it through verification and delivery. It works with [Matt Pocock’s skills](https://github.com/mattpocock/skills) or on its own.

Direct invocation starts work. Use `brief` for a read-only recommendation. Ask it to run a wave to work on independent tickets in parallel. After each feature, get a 15-second summary of what works, what is blocked and what to do next.

## Install

Clone this repository with Git in PowerShell or a macOS or Linux terminal.

```sh
git clone https://github.com/myn/mission-command.git
```

Copy [skills/mission-command](skills/mission-command) into the skills directory for each provider you use. You can also [download the ZIP](https://github.com/myn/mission-command/archive/refs/heads/main.zip) and copy the same folder.

| T3 provider | Personal installation | Automatic handoff instructions | Ask for the plan |
| --- | --- | --- | --- |
| Codex | `~/.codex/skills/mission-command/` | `~/.codex/AGENTS.md` | `$mission-command brief` |
| Claude Code | `~/.claude/skills/mission-command/` | `~/.claude/CLAUDE.md` | `/mission-command brief` |

For automatic recommendations, append [this paragraph](skills/mission-command/handoff.md) once to each applicable instructions file. Keep existing instructions. For a project-only install use `.agents/skills/` and `AGENTS.md` for Codex or `.claude/skills/` and `CLAUDE.md` for Claude Code.

For GitHub backlogs, install [Node.js](https://nodejs.org/) 20 or newer and [GitHub CLI](https://cli.github.com/). Run `gh auth login` if needed. Start a fresh T3 thread with the chosen provider in the project you want to work on.

## What should I work on?

Ask that question in a tracked project or use the command above. Mission Command checks your existing Matt Pocock labels, parent specs, dependencies and latest roadmap decisions. The brief changes with the tracker, without adding a second set of labels.

**Now** — Verify exports for #42. The two formats already shipped, so only the verification ticket needs implementation.

`$mattpocock-skills:implement #45 Verify both export formats against #42 and record the results.`

**Parallel** — #70 is an independent documentation fix.

**Waiting** — #45 → #46. Release notes follow verification.

For a complete approved graph it recommends `implement-spec` instead and identifies the first independent tickets. Claude Code uses slash commands. If the plugin requires direct user invocation, paste the suggested command into that provider.

## Run the backlog in one prompt

```text
/goal /mission-command /implement all the things
```

If your client reserves slash commands, send `$mission-command run all` in Codex or `/mission-command run all` in Claude Code. This starts work. Mission Command takes the current backlog, runs independent tickets together, checks results and starts newly unblocked work without waiting for another prompt. Feature updates leave the thread unsettled.

The run follows project permissions and delivery rules. It handles routine triage and implementation decisions using the available evidence. It respects explicit holds and human-only work, parks blocked tasks and continues elsewhere. It reports what still needs you when no further work can proceed. A host with persistent goals can carry work across turns. A skill alone cannot keep a closed client running.

## Try it

| Example prompt | What happens |
| --- | --- |
| `$mission-command` | Complete the highest-priority eligible task. |
| `$mission-command brief` | Read the backlog and recommend one next step. |
| `$mission-command #42 read only` | Explain dependencies and identify independent tasks for #42. |
| `$mission-command run the first ready wave of #42 only` | Execute eligible work, verify the results and stop before dependent tasks. |

The GitHub helper only reads data. A direct invocation can change files and follow your project's shipping rules. Parallel writes need a host that supports isolated workers.

[Read the guide](skills/mission-command/GUIDE.md) for a sample handoff, validation steps, other trackers and limitations.

## Test

From this repository, run the offline tests with no package installation.

```sh
node --test skills/mission-command/scripts/backlog.test.mjs
```

To check a live backlog, run `node skills/mission-command/scripts/backlog.mjs --verify OWNER/REPO` with your own target.

## License

[MIT](LICENSE)
