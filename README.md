# Mission Command

A Codex skill that reads your backlog, finds the next useful task and gives you one prompt to run. It works with [Matt Pocock’s skills](https://github.com/mattpocock/skills) or on its own.

Ask for a brief to see what is ready and why. Ask it to run a wave to work on independent tickets in parallel. After each feature, get a 15-second summary of what works, what is blocked and what to do next.

## Install

Clone this repository with Git in PowerShell or a macOS or Linux terminal.

```sh
git clone https://github.com/myn/mission-command.git
```

Copy the [mission-command folder](skills/mission-command) from inside `skills` to `~/.codex/skills/`. For a project-only install, copy it to `.agents/skills/` in that project. You can also [download the ZIP](https://github.com/myn/mission-command/archive/refs/heads/main.zip) and copy the same folder.

**Want a recommendation after ordinary prompts?** Append [this paragraph](skills/mission-command/handoff.md) once to `~/.codex/AGENTS.md` or your project's `AGENTS.md`. Preserve any existing instructions.

For GitHub backlogs, install [Node.js](https://nodejs.org/) 20 or newer and [GitHub CLI](https://cli.github.com/). Run `gh auth login` if needed. Start a fresh Codex session in the project you want to work on.

## Run the backlog in one prompt

```text
/goal /mission-command /implement all the things
```

If your client reserves slash commands, send `$mission-command run all`. This starts work. Mission Command takes the current backlog, runs independent tickets together, checks results and starts newly unblocked work without waiting for another prompt. Feature updates leave the thread unsettled.

The run follows project permissions and delivery rules. It parks blocked tasks and continues elsewhere. It reports what still needs you when no further work can proceed. A host with persistent goals can carry work across turns. A skill alone cannot keep a closed client running.

## Try it

| Send this to Codex | What happens |
| --- | --- |
| `$mission-command` | Read the backlog and recommend one next step. |
| `$mission-command #42 read only` | Explain dependencies and identify independent tasks for #42. |
| `$mission-command run the first ready wave of #42 only` | Execute eligible work, verify the results and stop before dependent tasks. |

The GitHub helper only reads data. An explicit run can change files and follow your project's shipping rules. Parallel writes need a host that supports isolated workers.

[Read the guide](skills/mission-command/GUIDE.md) for a sample handoff, validation steps, other trackers and limitations.

## Test

From this repository, run the offline tests with no package installation.

```sh
node --test skills/mission-command/scripts/backlog.test.mjs
```

To check a live backlog, run `node skills/mission-command/scripts/backlog.mjs --verify OWNER/REPO` with your own target.

## License

[MIT](LICENSE)
