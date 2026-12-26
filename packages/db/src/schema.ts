import { sql } from "drizzle-orm";
import { check, index, pgTable, uniqueIndex } from "drizzle-orm/pg-core";

/**
 * One row per instance. Holds values the instance generates for itself on
 * first boot, so a self-hoster never has to set them.
 */
export const instanceSettings = pgTable(
  "instance_settings",
  (t) => ({
    id: t.text().primaryKey().default("instance"),
    vapidPublicKey: t.text(),
    vapidPrivateKey: t.text(),
    createdAt: t.timestamp({ withTimezone: true }).defaultNow().notNull(),
  }),
  (table) => [
    check("instance_settings_single_row", sql`${table.id} = 'instance'`),
    check(
      "instance_settings_vapid_pair",
      sql`(${table.vapidPublicKey} is null) = (${table.vapidPrivateKey} is null)`,
    ),
  ],
);

/** Better Auth's own table. Field names must match what Better Auth expects. */
export const user = pgTable("user", (t) => ({
  id: t.text().primaryKey(),
  name: t.text().notNull(),
  email: t.text().notNull().unique(),
  emailVerified: t.boolean().notNull().default(false),
  image: t.text(),
  createdAt: t.timestamp({ withTimezone: true }).defaultNow().notNull(),
  updatedAt: t.timestamp({ withTimezone: true }).defaultNow().notNull(),
}));

/** Better Auth's own table. Field names must match what Better Auth expects. */
export const session = pgTable("session", (t) => ({
  id: t.text().primaryKey(),
  userId: t
    .text()
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  token: t.text().notNull().unique(),
  expiresAt: t.timestamp({ withTimezone: true }).notNull(),
  ipAddress: t.text(),
  userAgent: t.text(),
  createdAt: t.timestamp({ withTimezone: true }).defaultNow().notNull(),
  updatedAt: t.timestamp({ withTimezone: true }).defaultNow().notNull(),
}));

/** Better Auth's own table. Holds the password hash for email and password sign-in. */
export const account = pgTable("account", (t) => ({
  id: t.text().primaryKey(),
  userId: t
    .text()
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accountId: t.text().notNull(),
  providerId: t.text().notNull(),
  accessToken: t.text(),
  refreshToken: t.text(),
  idToken: t.text(),
  accessTokenExpiresAt: t.timestamp({ withTimezone: true }),
  refreshTokenExpiresAt: t.timestamp({ withTimezone: true }),
  scope: t.text(),
  password: t.text(),
  createdAt: t.timestamp({ withTimezone: true }).defaultNow().notNull(),
  updatedAt: t.timestamp({ withTimezone: true }).defaultNow().notNull(),
}));

/** Better Auth's own table. Holds a User's registered passkeys. */
export const passkey = pgTable(
  "passkey",
  (t) => ({
    id: t.text().primaryKey(),
    name: t.text(),
    publicKey: t.text().notNull(),
    userId: t
      .text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    credentialID: t.text().notNull(),
    counter: t.integer().notNull(),
    deviceType: t.text().notNull(),
    backedUp: t.boolean().notNull(),
    transports: t.text(),
    createdAt: t.timestamp({ withTimezone: true }).defaultNow(),
    aaguid: t.text(),
  }),
  (table) => [index("passkey_credential_id_idx").on(table.credentialID)],
);

/** Better Auth's own table. Field names must match what Better Auth expects. */
export const verification = pgTable("verification", (t) => ({
  id: t.text().primaryKey(),
  identifier: t.text().notNull(),
  value: t.text().notNull(),
  expiresAt: t.timestamp({ withTimezone: true }).notNull(),
  createdAt: t.timestamp({ withTimezone: true }).defaultNow(),
  updatedAt: t.timestamp({ withTimezone: true }).defaultNow(),
}));

/** A group of people who share one calendar, one set of lists and one set of chores. */
export const household = pgTable("household", (t) => ({
  id: t
    .text()
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: t.text().notNull(),
  timeZone: t.text().notNull(),
  createdAt: t.timestamp({ withTimezone: true }).defaultNow().notNull(),
}));

/** A role on a Member row. A Member with no User has no role. */
export const memberRoles = ["admin", "adult", "helper"] as const;

/**
 * A person in a Household, with or without a login. Archiving sets
 * `archivedAt` instead of deleting, so past records keep the Member's name.
 */
export const member = pgTable(
  "member",
  (t) => ({
    id: t
      .text()
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    householdId: t
      .text()
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    userId: t.text().references(() => user.id, { onDelete: "cascade" }),
    displayName: t.text().notNull(),
    color: t.text(),
    role: t.text({ enum: memberRoles }),
    archivedAt: t.timestamp({ withTimezone: true }),
    createdAt: t.timestamp({ withTimezone: true }).defaultNow().notNull(),
  }),
  (table) => [
    uniqueIndex("member_household_user_unique")
      .on(table.householdId, table.userId)
      .where(sql`${table.userId} is not null`),
  ],
);

/**
 * A link that grants a role in a Household to whoever redeems its token.
 * The token itself is never stored, only its hash, so a database leak can't
 * be replayed as a working invite. When `claimMemberId` is set, accepting
 * links the User to that existing Member instead of creating a new one.
 */
export const invite = pgTable("invite", (t) => ({
  id: t
    .text()
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  householdId: t
    .text()
    .notNull()
    .references(() => household.id, { onDelete: "cascade" }),
  role: t.text({ enum: memberRoles }).notNull(),
  claimMemberId: t.text().references(() => member.id, { onDelete: "set null" }),
  tokenHash: t.text().notNull().unique(),
  createdByUserId: t
    .text()
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  expiresAt: t.timestamp({ withTimezone: true }).notNull(),
  usedAt: t.timestamp({ withTimezone: true }),
  revokedAt: t.timestamp({ withTimezone: true }),
  createdAt: t.timestamp({ withTimezone: true }).defaultNow().notNull(),
}));
