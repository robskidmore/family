# Visibility: an opt-in floor, a Subject rule and one filter

Modules on the way hold writing about people, not just shared plans: notes on a Member's personality and love language, Journals, and Council notes that only some of the family attend. ADR 0002 makes every row carry a Household ID, which keeps one family out of another's data. It says nothing about who inside a Household may read a row. This ADR fills that gap.

Four rules, together:

- **An opt-in floor.** A Helper reaches no module until that module's Spec says so. Forgetting to opt a module in locks a kid out of it, and somebody reports that within a day. Forgetting to opt out leaks quietly and may never be noticed.
- **The Subject rule.** A note or Journal entry names the Member it is about, and that Member never sees it, whatever their role. Being the Subject of a row is not the same as being assigned one: a Chore assigned to a Member still shows to them. The rule survives a Claim, so a teenager who takes over their Member does not inherit the notes written about them.
- **Private entries.** A Journal entry or a Note is visible only to the User who wrote it, and sharing it is a deliberate act. This is the one gate an Admin cannot pass. Spec #1 puts an ex-partner in a shared-custody Household as a second Admin, and that person must not be able to read the other parent's journal. An Admin reaches everything else in the Household.
- **One filter.** Every router passes through one visibility layer in `packages/api`. ADR 0004 already makes the API the place access is enforced, and a check written per route is how the one forgotten route leaks.

Two consequences follow for things that have no viewer.

A Kiosk has nobody signed in, so it cannot apply the Subject rule or know whose private entries to hide. It shows only what every Member of the Household may see, which makes it the lowest viewer in the app. No notes, no Journals, no gated Council on a wall screen.

A live update would otherwise leak through the back door. ADR 0004 notifies a Household's channel and each client refetches, so a note added about a Member would wake that Member's client, and a refetch that returns nothing still says something changed. The server holds each WebSocket's User, so it drops the notice for a client that cannot see what changed. That refines ADR 0004 rather than contradicting it.

The app shows no sign that hidden content exists. A "2 notes hidden" line would tell a kid that notes about them exist, which is the thing being kept from them.

## Considered options

- **A visibility field on every row.** Every module would carry the same machinery whether or not it needs it, and a Household would face a choice on every note it writes.
- **A role gate per module and nothing finer.** Councils break it on day one: Executive Council is parents only while Family Council is everyone, so one module needs two answers.
- **Opt out rather than opt in.** Less typing per module Spec, and the failure mode is a silent leak.
- **No Admin limit at all.** Simpler, and wrong for the shared-custody Household that Spec #1 already describes.

## Consequences

Each module's Spec states whether a Helper reaches it, and names any per-item visibility it needs. A module that says nothing is closed to Helpers.

No competitor does this. The #42 research found no family organizer with notes a parent keeps from a kid, so the edge cases arrive without prior art to copy.
