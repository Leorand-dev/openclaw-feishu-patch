<div align="center">

# openclaw-feishu-patch

**One streaming card per turn for the OpenClaw Feishu channel plugin**

[![verify-patch](https://github.com/Leorand-dev/openclaw-feishu-patch/actions/workflows/verify.yml/badge.svg)](https://github.com/Leorand-dev/openclaw-feishu-patch/actions/workflows/verify.yml)
&nbsp;·&nbsp; **English** · [简体中文](README.zh-CN.md)

Current patch version: **v5.19** · current target: `2026.12.18`

Developed by **微智实验室** using **MiniMax M4**.

</div>

---

## What this project does

This repository turns a Feishu agent turn into one readable CardKit card:

- the answer stays in one streaming card;
- tool activity is grouped in a collapsed `🧾 过程记录` panel;
- status, reasoning and commentary never pollute the answer;
- outbound notices are folded into the same card;
- late answers are appended instead of overwriting delivered text;
- long answers continue across up to three pages;
- installation only accepts explicitly reviewed plugin builds.

The repository contains the patch, installer and tests. It does not redistribute the upstream plugin.

## Quick start

### 1. Select the plugin copy the gateway actually loads

Run:

```sh
openclaw plugins list --json
```

Use the Feishu plugin path reported there. A host that has been upgraded may contain more than one plugin directory.

For a typical installation, the monitor path looks like this:

```sh
TARGET=$(find ~/.openclaw/npm/projects/*/node_modules/@openclaw/feishu/dist/.setup \
  -maxdepth 1 -name 'monitor.account-*.mjs' -print -quit)
```

If the host has several matches, do not rely on the first one. Set `TARGET` manually to the monitor inside the active plugin directory.

### 2. Check, install and restart

```sh
./install.sh --check "$TARGET"
./install.sh --restart "$TARGET"
```

`--check` is read-only. `--restart` installs the patch, restarts the gateway through the host service manager and waits for a health check.

Do not restart while a Feishu turn is in progress. To install without restarting, run `./install.sh "$TARGET"` and restart later through the normal service manager.

Requirements: Linux, macOS or WSL; `bash`; `patch`; and the platform integrity utility used by the installer.

## Supported builds

| upstream series | supported builds |
|---|---|
| 2026.11 | `2026.11.1`, `2026.11.2`, `2026.11.3`, `2026.11.5`, `2026.11.6`, `2026.11.7`, `2026.11.9`, `2026.11.10`, `2026.11.12`, `2026.11.13` |
| 2026.12 | `2026.12.1`, `2026.12.3`, `2026.12.4`, `2026.12.5`, `2026.12.6`, `2026.12.7`, `2026.12.10`, `2026.12.12`, `2026.12.13`, `2026.12.15`, `2026.12.16`, `2026.12.17`, `2026.12.18` |

`2026.11.8` and `2026.10.10` are not supported by this release.

The installer identifies the exact reviewed build from the installed files. It does not trust a version string alone, and it refuses unknown or ambiguous input before changing anything.

Detailed build records remain in [`AGENTS.md`](AGENTS.md), [`VERIFICATION.md`](VERIFICATION.md) and [`FUNCTION-REFERENCE.md`](FUNCTION-REFERENCE.md), so this README stays focused on installation and behaviour.

## What the card looks like

```text
① Answer
   Only the final answer is written here.

② Status
   ⏳ Preparing → 🔧 tools running → ✍️ writing → ✅ completed

③ Notices
   Non-answer outbound notices are folded here.

④ Process record
   A collapsed panel containing reasoning and grouped tool rows.

⑤ Optional footer
   Identity information appears only when available.
```

The card is designed to avoid:

- separate tool-result messages;
- duplicate answer bubbles;
- status text mixed into the answer;
- reasoning or commentary leaking into the answer;
- a late final payload replacing text the user already read;
- an empty process panel on a plain question-and-answer turn.

## What changed in v5.19

- **Safer page closing.** Page transitions finish before final close captures the active session and page state.
- **Correct revised answers.** A changed final answer is not cut using an offset from an older snapshot.
- **Growth during close.** Text that grows while page closing is in flight is paged again before final delivery.
- **Notice routing.** A completed write from an old card cannot restore or update a newer turn entry.
- **Media text.** Explicit `never` routing wins over block hooks, including TTS and separately sent media text.
- **Channel selection.** The installer follows the channel file actually imported by the monitor.
- **Two-file recovery.** Monitor and channel files are prepared and checked before replacement; a second-file failure triggers compensation and a truthful recovery report.
- **Backup rotation.** The newest pristine copy of each distinct source is protected without retaining every duplicate.
- **Isolated installer tests.** Service managers and health probes are stubbed on Linux and macOS.

## Installation safety

The installer:

1. identifies the installed monitor build;
2. resolves the channel file from the monitor import;
3. prepares both replacement files;
4. validates both results before touching either target;
5. keeps pristine backups for rollback;
6. replaces the files and compensates if the second replacement fails;
7. reports the exact remaining state if compensation also fails.

A two-file replacement is not fully atomic against forced termination or power loss. If the installer reports `recovery=incomplete`, do not restart the gateway until the reported files and retained backups have been reviewed.

## Verification

For an installed target:

```sh
./install.sh --check "$TARGET"
node tests/run-all.mjs "$TARGET"
python3 tools/check_docs.py
python3 tools/verify_patch.py --all=patches
python3 tools/pin_release.py --check
```

Current v5.19 results:

- current build: 11/11 suites passed, 0 failed, 485 assertions executed;
- all 23 supported builds: runtime matrix passed;
- installer self-test: 45 cases passed, 0 failed;
- deployment: all six production hosts passed remote tests, backup, service, health,
  connection and enabled-account probe checks;
- CI: fetches every supported upstream build, applies and reverses the patch, runs installer checks and test suites.

Local tests and deployment health do not replace client acceptance. A real Feishu tool turn and visual review are still required to confirm the final card layout in the Feishu client.

## Installer reference

| option | effect |
|---|---|
| `--check <target>` | report `pristine`, `patched` or `unknown`; never modifies the target |
| `--dry-run <target>` | validate the exact target without writing |
| `<target>` | install the patch without restarting |
| `--restart <target>` | install, restart the gateway and wait for a health check |
| `--rollback <target>` | restore the newest pristine monitor and channel backups |
| `--version` | print the patch version and supported builds |

| exit code | meaning |
|---|---|
| `0` | success, including `--check` and `--dry-run` |
| `1` | usage error or unknown target |
| `2` | the patch does not apply or validation failed |
| `3` | another install holds the lock |
| `4` | channel selection, validation or replacement failed; inspect the compensation result |
| `5` | gateway restart or health check failed |
| `6` | rollback or in-place upgrade failed |

## Rollback

```sh
./install.sh --rollback "$TARGET"
```

Then restart the gateway through the host's normal service manager. Rollback validates both pristine sources before replacing either file. If a source is missing, both targets remain unchanged.

## Troubleshooting

- **`status=unknown`**: the installed build is not supported. Do not force the patch; upgrade to a supported build or wait for a reviewed release.
- **Several plugin directories exist**: use the path reported by `openclaw plugins list --json`.
- **The patch disappeared after a plugin upgrade**: upgrades replace `dist/`; run the installer again.
- **The gateway is handling a turn**: wait until the turn finishes before restarting.
- **`recovery=incomplete`**: review the reported target state and retained backups before restarting.
- **The card still needs visual confirmation**: run one real Feishu tool turn and check the status line, process panel, final answer and absence of residual loading.

## Documentation

| file | purpose |
|---|---|
| [`AGENTS.md`](AGENTS.md) | agent runbook, exact build records, install and recovery rules |
| [`VERIFICATION.md`](VERIFICATION.md) | release verification, test matrix and version history |
| [`FUNCTION-REFERENCE.md`](FUNCTION-REFERENCE.md) | Chinese function and behaviour reference |
| [`RELEASING.md`](RELEASING.md) | release, CI, publication and deployment rules |
| [`README.zh-CN.md`](README.zh-CN.md) | Simplified Chinese README |

## License

[MIT](LICENSE) © 2026 Leorand-dev
