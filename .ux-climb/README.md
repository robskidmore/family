# ux-climb

`config.json` is what `/ux-score` and `/ux-climb` read. See
`~/.claude/skills/ux-score/SETUP.md` for what each field means.

Two things this repo needs that the config cannot say on its own:

- Shots come from `next dev`, which draws its own indicator bottom-left.
  `hide-dev-chrome.mjs` hides it. Point each web screen in `climb.json` at it:
  `"setup": ".ux-climb/hide-dev-chrome.mjs"`.
- `devCommand` launches through `.claude/skills/qa-family/qa-up.sh`, which
  starts an instance with an empty database. `signIn` then signs the first User
  up, which is what creates the Household the shots are taken in.

Checked on commit 00ad335: `/members` shot as the Admin, with two Members.
