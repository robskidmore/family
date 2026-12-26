# Family features

What a User can do in Family, and the QA Journey that proves each one. Drive
them with the helpers in `../SKILL.md`.

| Feature                        | File                                                             | QA Journey state                                                                                                      |
| ------------------------------ | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Sign-up and Household setup    | [sign-up-and-household-setup.md](sign-up-and-household-setup.md) | First sign-up and Household creation driven as part of the Claim QA Journey; the refusal and open-mode paths untested |
| Signing in                     | [signing-in.md](signing-in.md)                                   | Password and passkey untested here, email paths need a mail server                                                    |
| Invites                        | [invites.md](invites.md)                                         | Untested                                                                                                              |
| Claim invites                  | [claim-invites.md](claim-invites.md)                             | Driven, five passes in five on commit d226997                                                                         |
| Members and Household settings | [members.md](members.md)                                         | Untested                                                                                                              |

Nothing here costs money. The only external system is SMTP, and the QA Journeys
that need it say so and name the throwaway substitute.

Not covered yet, because the app has no UI for them: Calendar, Lists, Chores,
Notifications, Kiosk, and everything else in `GLOSSARY.md` beyond Households,
Members, Users and invites. The worker and realtime services only run under the
Compose stack, which does not start at HEAD.
