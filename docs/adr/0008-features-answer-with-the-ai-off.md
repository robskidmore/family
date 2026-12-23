# Every feature answers with the AI Assistant off

ADR 0003 says a Self-hosted instance must run with no third-party accounts, and the #43 research settled the AI Assistant as one setting that is off by default. Most Households will never configure a model. A Household on a Raspberry Pi that does configure a local one waits about 30 seconds for an answer.

So the AI Assistant is a front door, not the mechanism. Any question the product promises to answer, the app answers on its own: from stored rows, with no model in the path. "Can I watch TV?" is answered by reading the Privileges an Agreement grants and checking its conditions against the Chores table. The Assistant's job is to take the question in plain words and read the answer back, not to work the answer out.

This holds for every module that answers a question, not only Agreements. Plans, Goals and Habits, and the Reading List all face the same pull, and all follow this rule.

## Considered options

- **Let the model read the prose and decide.** Cheapest to build and the reason to want an assistant. It makes the feature useless for the Households that never set up a model, and the #43 research warns that 1B to 4B local models invent a rule when none covers the question. ADR 0001 also rules out a feature that only Hosted Households get, and a model nobody self-hosts is close to that.
- **Require a model for the modules that answer questions.** Honest about the dependency, and it turns a free household organizer into one with an API bill.

## Consequences

Anything the app must answer needs enough structure to be answered by a query. That is why an Agreement carries named Privileges and checkable conditions next to its prose, rather than prose alone.

A module Spec that wants to answer a new kind of question states the rows and the query that answer it. If it cannot, the module reports what it knows and says nothing more. It does not fall back to the model.
