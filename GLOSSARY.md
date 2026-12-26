# Family

A household organizer that families run on their own server or on our hosted service. People in a Household share a calendar, lists and chores.

## Language

### People

**Household**:
A group of people who share one calendar, one set of lists and one set of chores. Usually the people under one roof.
_Avoid_: family, home, group, organization, tenant

**Member**:
A person in a Household. A Member can exist without a login, which is how young kids are added.
_Avoid_: profile, person, child, kid (as a type)

**Archived Member**:
A Member removed from a Household. Past Chores and events still show their name.
_Avoid_: deleted member, former member

**User**:
Someone who can sign in. A User is linked to one Member in each Household they belong to, and can belong to more than one Household.
_Avoid_: account, login

**Admin**:
A User who manages a Household's Members, invites and settings. Every Household has at least one.

**Adult**:
A User who can use every module in a Household but cannot manage it.
_Avoid_: parent, standard user

**Helper**:
A User who takes part in a Household but can only change what they added themselves. They cannot manage the Household, and they cannot leave it.
_Avoid_: kid, child, minor, restricted, limited

**Claim**:
When a User takes over a Member that an adult created without a login, so that person can now sign in.
_Avoid_: activate, convert

**Subject**:
The Member a note or Journal entry is about. A Subject never sees what is written about them, whatever their role.
_Avoid_: target, owner, topic

**Kiosk**:
A shared screen, such as a wall tablet, that shows one Household and lets Members without a login use it.
_Avoid_: display mode, tablet view

**Pairing**:
Linking a device to one Household as a Kiosk, using a one-time code an Admin creates.
_Avoid_: kiosk login, device registration

### Modules

**Calendar**:
The Household's shared schedule of events, in the Household's time zone.

**Calendar feed**:
A read-only subscription URL that lets a phone's calendar app show the Household's Calendar.
_Avoid_: ICS link, sync

**List**:
A shared checklist, such as groceries or packing.
_Avoid_: shopping list (as a type), to-do

**Chore**:
A task assigned to a Member, often recurring.
_Avoid_: task, job

**Rotation**:
A Chore's list of Members who take turns being assigned it.
_Avoid_: round robin, schedule

**Agreement**:
Written terms binding one or more named Members, which take effect when each of them accepts. Changing the terms makes a new version to accept, and keeps the old one.
_Avoid_: rule, contract, policy

**Privilege**:
A named thing a Household grants under an Agreement's conditions, such as screen time. The app reports whether a Member has it right now, and why.
_Avoid_: reward, permission, perk

**Balance**:
The points a Member has saved. Every module that credits points credits the same Balance, and a Household decides what a point is worth.
_Avoid_: score, stars, wallet, allowance

**Reward**:
Something a Household offers in exchange for points, at a price it sets.
_Avoid_: prize, treat, perk

**Redemption**:
A Member's request to spend points on a Reward. The points leave their Balance when an Adult approves it.
_Avoid_: purchase, claim, cash out

**Approval**:
A credit or a Redemption waiting on an Adult or an Admin. Marking a Chore done does not add points until its Approval goes through.
_Avoid_: review, pending, request

**AI Assistant**:
A plain-words front door to what the app already knows. It never works an answer out and never performs a write. Off until a Household configures a model.
_Avoid_: AI, bot, chat, copilot

**Proposed change**:
A write the AI Assistant has filled in. It does nothing until the User who asked for it confirms it.
_Avoid_: suggestion, draft, pending action

**Council**:
A standing conversation with a named set of attendees. A Household's Family, Executive and Limited Councils, and a One on One, differ only in who attends.
_Avoid_: council meeting (as one thing), committee, forum

**Meeting**:
One sitting of a Council, with its own agenda and notes. A note can be marked as a decision.
_Avoid_: sitting, session, event

**Commitment**:
One thing a Member agreed to do, with a due date. Often made in a Meeting, but a Member can make one anywhere. Unlike a Chore, it happens once and nobody takes turns at it.
_Avoid_: task, to-do, action item, follow-up

**Plan**:
Written steps a Household agreed in advance for a situation, with a Member named against each step. A named step is not a Commitment: it has no due date and nothing happens today.
_Avoid_: procedure, playbook, checklist

**Goal**:
An outcome a Member is working toward, with a target and an end, such as graduating. Unlike a Habit, it finishes.
_Avoid_: objective, milestone, target (as the thing itself)

**Habit**:
Something a Member does on a cadence with no end, such as exercising. It records a tick per day, and may carry a target such as 20 push-ups or 30 minutes. A streak is computed from the ticks, never stored.
_Avoid_: routine, streak (as the thing itself), recurring goal

**Reading List**:
A Member's record of the Books they are reading and have read. A Household picks one unit for it, books, pages or minutes, and points accrue in that unit.
_Avoid_: library, bookshelf, log

**Book**:
One title on a Reading List, recorded whichever unit the Household counts in.
_Avoid_: title, read, entry

**Notification**:
A message the worker sends to a Member's device or inbox, such as a Chore reminder or an upcoming event. It goes out by Web Push, or by email when SMTP is set.
_Avoid_: alert, ping

**Private entry**:
A Journal entry or Note that only the User who wrote it can read. The one thing an Admin cannot see.
_Avoid_: personal note, secret, hidden

### Running the app

**Self-hosted instance**:
A copy of the app that someone runs on their own hardware from our Docker image.
_Avoid_: on-prem, local install

**Hosted service**:
The paid copy of the app that we run. Same code and image as a Self-hosted instance.
_Avoid_: cloud version, SaaS, pro
