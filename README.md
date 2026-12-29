# pilot

A Claude Code plugin that spends your usage where it matters. Website: **[pilot-plugin.vercel.app](https://pilot-plugin.vercel.app)**

- **Auto effort.** Every prompt gets the reasoning effort it needs: quick questions run at Low, hard work at High.
  A judge picks it (Jev with a TypeSafe key, or Haiku on your own login).
  A level you ask for by name ("use max effort") wins; one you only quote, paste or ask about does not.
- **Plan mode.** While you plan, Auto never picks below Medium (setting *Never below in plan mode*).
- **Handoff waits for subagents.** It starts once the turn and every running subagent are done; Cancel calls it off.
- **Limit guard.** Past 85% of your 5-hour or weekly limit, Auto never goes above High. **Save** caps it at Medium.
- **Memory.** After 10 quiet minutes Haiku writes what the chat did and left open (🔔) to
  `~/.claude/pilot/atmintis/<project>.md`; the next chat of that project starts with its last entries.
  `/pilot prisimink <word>` searches, `/pilot atlikta <word>` closes an item. Settings: `memory`, `memoryModel`.
- **Working guide.** Claude hands reading, searching, mechanical edits and test runs to Haiku subagents, keeps
  judgement for itself, writes the shortest code that works, loads the right design skill and the security skill
  when a change needs them.
- **Asks before big jobs.** For a whole site, a campaign or a new feature with an unclear goal, Claude first asks 2 or 3
  short questions: the goal, the audience, examples you like. Small jobs start right away.
- **Tidy structure.** One job per file, one home per kind of code, a search for an existing component before a new
  one, and refactoring in small steps that never change behaviour.
- **Code map.** Every new file opens with a one-line comment on its job, and a project's `CODEMAP.md` says where
  each kind of change goes, so Claude opens the right file instead of searching. Bundles **code-map**: ask it to map
  a project or tidy its file layout by topic, and it moves files in small verified steps.
- **kodo-darbas, one skill for all code work.** The model ladder and subagent briefs, context saving, shortest-path
  code, tests, debugging, review, refactoring, git, deploys and stack cards (TS, React, Next, Vite, TanStack Query,
  Zod, Drizzle, Postgres, Supabase), read in parts only as a task needs them. The guide points code work at it.
- **Proven speedups.** Bundles **make-fast**: tell Claude what feels slow and it profiles it, tries the fix in a private
  copy, checks the output is identical and times old against new with a control run. You see the diff and the numbers;
  only a verified patch can be applied, and it can be undone. Idea from [fast-anything](https://github.com/EL4CTEO/fast-anything), own code.
- **Fable plans, Opus builds.** On a model above Opus, the chat plans, decides and checks the diff, and an Opus
  subagent writes the code. Money, security and migrations stay with the chat's model.
- **Ready for the newest models.** Auto effort works on Opus 5.6, Sonnet 5.6 and Fable 5.2. A chat that starts on
  Opus 5.6 also gets a short extra guide from Anthropic's own advice: work numbers out, keep research narrow, stay
  inside word limits.
- **One quiet line** above the prompt: effort, model, context, and a thin line that moves while Claude works.
  The higher the effort, the slower it moves.
- **Compaction by Haiku**, far cheaper than the chat's model.
- **Design.** Bundles the [ui-ux skill](https://github.com/P1tak4s/ui-ux-skill): direction, type, colour, motion and review for any UI change.
- **SEO and AI search.** Bundles the [seo-geo skill](https://github.com/P1tak4s/seo-geo-skill): technical SEO, content, schema, AI citations, local, hreflang.
- **Security.** Bundles Cloudflare's [security-audit skill](https://github.com/cloudflare/security-audit-skill).
- **Writing.** Bundles [humanizer](https://github.com/blader/humanizer), [stop-slop](https://github.com/hardikpandya/stop-slop), [unslop](https://github.com/MohamedAbdallah-14/unslop) and [avoid-ai-writing](https://github.com/P1tak4s/avoid-ai-writing) so copy reads like a person wrote it, plus **lt-rasyba** for Lithuanian spelling, punctuation and style.

## Install

You need Claude Code (VS Code extension, desktop app or terminal) signed in to your Claude account. Nothing else:
no key, no terminal.

**1. Add and install.** Type these three lines into Claude Code's chat box, one at a time, pressing Enter after each:

```text
/plugin marketplace add P1tak4s/pilot
```

```text
/plugin install pilot@pilot
```

```text
/reload-plugins
```

Or paste this one message and let Claude do it:

```text
Install the pilot plugin for me: run `claude plugin marketplace add P1tak4s/pilot` and then `claude plugin install pilot@pilot`. When both succeed, tell me to run /reload-plugins.
```

**2. Setup.** A short panel opens above the prompt. The defaults are good: press **Done**. Open it again any time with
`/pilot setup` or the ⚙ on the line above the prompt.

**3. Check it works.** Above the prompt you now see one quiet line, like `Low  Opus  ◔ 12%  ⚙`. Send a prompt: a thin
line moves under it while Claude works. In the terminal, if `/pilot` says the mod is not loaded, add this to
`~/.claude/settings.json` and restart:

```json
{ "env": { "CLAUDE_CODE_ENABLE_FUNCTION_HOOKS": "1" } }
```

**Another plugin already draws a line above the prompt?** Switch it off, or two bars draw there: `/plugin`, pick it,
**Disable**.

**Faster judge (optional).** With a [TypeSafe](https://typesafe.ai) key, Jev picks the effort in about 0.25 s instead
of Haiku's 1 s. Run `/plugin configure pilot@pilot` and paste it under *TypeSafe API key*. Without a key, Haiku judges
on your own Claude login.

**Code on your API credits (optional).** Run `/plugin configure pilot@pilot`, set *API worker* to `anthropic`,
`openai` (needs the `codex` CLI) or `other` (any Anthropic-compatible endpoint such as `https://openrouter.ai/api`),
and paste the key under *API key*. The chat then hands substantial coding jobs to a headless agent that runs on that key,
not on your subscription, and checks the result itself. Commits and deploys stay with the chat.

**Update:** press **Update** when the line says a new version is out, or run `/plugin marketplace update pilot`, then `/reload-plugins`.
**Remove:** `/plugin uninstall pilot@pilot`.

## The line above the prompt

| Shows | Means |
|---|---|
| **Auto High** | the effort Auto picked. Press it to switch Auto off (it then reads `High (manual)`) and on again |
| Opus | the chat's model |
| ◔ 38% context | how full the context is |
| 7/10 prompts light | prompts this session that ran at Low |
| 3/4 agents on Haiku | subagents this session that ran on Haiku |
| 12m | the prompt cache runs out soon (shown only when low) |
| ● 91% · max High **Save** | close to a usage limit; the limit guard is on. **Save** caps lower |
| **Compact** | shown once the context passes 30%; opens a bar for an optional note, then Haiku writes the summary |
| ● v2.0.6 out **Update** | a newer pilot is out; **Update** installs it, then reload the window |
| ⚙ | settings |
| › | folds the line down to the effort word |

## Commands

`/pilot setup` · `/pilot settings` · `/pilot stats` · `/pilot handoff` · `/pilot debug`

## Credits

Code rules from [ponytail](https://github.com/DietrichGebert/ponytail) (MIT). Security skill by Cloudflare (MIT). Writing skills by Siqi Chen, Hardik Pandya and Mohamed Abdallah (MIT).

## License

MIT, see [LICENSE](LICENSE).
