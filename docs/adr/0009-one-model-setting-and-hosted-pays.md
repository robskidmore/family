# One model setting, and the Hosted service pays for a model

The AI Assistant needs a model, and ADR 0003 says a Self-hosted instance must run with no third-party accounts. One instance setting covers it, with three values:

- **off**, the default. A fresh instance needs no account anywhere.
- **a cloud provider with the Admin's own API key.**
- **any OpenAI-compatible URL**, which covers Ollama and anything else that speaks that shape.

The Vercel AI SDK's first-party packages cover all three under Apache-2.0, so no community provider is needed. Ollama ships as an optional Compose profile rather than a fourth service that always runs, in keeping with ADR 0005.

The key lives in an environment variable, like SMTP, and never in the database. Spec #1 keeps VAPID keys in a row because the app generates them; a model key is supplied, so there is nothing to encrypt at rest and nothing to leak from a backup. The cost is a restart to change a key.

The setting is per instance, not per Household. One instance can hold several Households when `SIGNUP_MODE=open`, but the self-hoster pays the bill, so the self-hoster owns the setting. `SIGNUP_MODE` and SMTP already work this way.

## The Hosted service pays, and ADR 0001 still holds

The Hosted service configures a model and pays for it, with a spend cap per Household.

ADR 0001 says Hosted sells backups, email delivery, uptime and updates, and does not sell extra features. Paying for a model is the same shape as email delivery: a self-hoster configures their own SMTP and gets mail, or configures nothing and does without. Hosted does it for you. The code is identical, and a self-hoster with their own key gets exactly what a Hosted Household gets.

At roughly 2,000 tokens in and 150 out per question, Claude Haiku 5.5 costs about $0.0003 a question, so a Household asking ten questions a day costs us about 9 cents a month. Haiku is a default and not a lock-in, since the same setting points anywhere. Gemini's free tier is out: it uses submitted content to improve Google products, and a Household's notes are not ours to hand over.

Hitting the cap costs a Household the plain-words front door and nothing else. ADR 0008 already makes every answer available from the normal screens with no model in the path, so the Assistant says it is resting and the app carries on.

## Considered options

- **Require your own key on Hosted too.** Dead even with self-hosting, and it asks a family that pays us to run the app to go and open an account with a model vendor.
- **Ship a local model in the image.** No account anywhere and no bill. It also adds gigabytes to an image that has to run on a Raspberry Pi, where the #43 research measured about half a minute per answer.
- **Per-Household keys.** Useful for the few families sharing one instance, at the price of a second place secrets live and a support path for each.

## Consequences

A self-hoster who sets nothing has no Assistant, and the product still works. That gap is documented rather than hidden.

The per-question cost rests on estimated token counts, not measured ones. The first real Hosted month replaces the estimate.
