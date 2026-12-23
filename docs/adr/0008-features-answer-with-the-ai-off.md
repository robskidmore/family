# Every feature answers with the AI Assistant off

ADR 0003 says a Self-hosted instance must run with no third-party accounts, and the #43 research settled the AI Assistant as one setting that is off by default. Most Households will never configure a model. A Household on a Raspberry Pi that does configure a local one waits about 30 seconds for an answer.

So the AI Assistant is a front door, not the mechanism. Any question the product promises to answer, the app answers on its own: from stored rows, with no model in the path. "Can I watch TV?" is answered by reading the Privileges an Agreement grants and checking its conditions against the Chores table. The Assistant's job is to take the question in plain words and read the answer back, not to work the answer out.

This holds for every module that answers a question, not only Agreements. Plans, Goals and Habits, and the Reading List all face the same pull, and all follow this rule.

## The same rule for writes

The Assistant also takes an instruction in plain words, not only a question, and the rule does not change: it never performs a write itself.

A read runs straight away, scoped to the asking User exactly as the rest of the API scopes them, so the Assistant can never return a row that User could not open. A write becomes a **Proposed change**: the Assistant fills the form in, the User reads it back and confirms or declines, and the normal API does the work. Nothing happens until that confirmation.

This is the pattern the Rebound assistant uses, where a tool call is run as a read, proposed, or refused for a name that was never offered.

Two things follow. A mis-parsed instruction is visible before it lands, rather than after. And a small local model becomes a wording problem rather than a correctness one, which matters because the #43 research measured no quality for 1B to 4B models and warned that they invent rules.

## Considered options

- **Let the model read the prose and decide.** Cheapest to build and the reason to want an assistant. It makes the feature useless for the Households that never set up a model, and the #43 research warns that 1B to 4B local models invent a rule when none covers the question. ADR 0001 also rules out a feature that only Hosted Households get, and a model nobody self-hosts is close to that.
- **Require a model for the modules that answer questions.** Honest about the dependency, and it turns a free household organizer into one with an API bill.

## Consequences

Anything the app must answer needs enough structure to be answered by a query. That is why an Agreement carries named Privileges and checkable conditions next to its prose, rather than prose alone.

A module Spec that wants to answer a new kind of question states the rows and the query that answer it. If it cannot, the module reports what it knows and says nothing more. It does not fall back to the model.
