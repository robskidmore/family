"use client";

import { useState } from "react";

import { passkey, useListPasskeys } from "@family/auth/client";
import { Button } from "@family/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@family/ui/field";
import { Input } from "@family/ui/input";

export function PasskeyManager() {
  const { data: passkeys, isPending } = useListPasskeys();
  const [name, setName] = useState("");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function onAdd(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(undefined);

    const { error: addError } = await passkey.addPasskey({
      name: name || undefined,
    });

    setPending(false);
    if (addError) {
      setError(addError.message ?? "Couldn't add passkey");
      return;
    }
    setName("");
  }

  async function onRemove(id: string) {
    setError(undefined);

    const { error: removeError } = await passkey.deletePasskey({ id });
    if (removeError) {
      setError(removeError.message ?? "Couldn't remove passkey");
    }
  }

  return (
    <FieldGroup>
      <h2 className="text-lg font-semibold">Passkeys</h2>
      {isPending ? (
        <p className="text-muted-foreground text-sm">Loading…</p>
      ) : passkeys && passkeys.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {passkeys.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-2"
            >
              <span>{item.name ?? "Unnamed passkey"}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onRemove(item.id)}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground text-sm">No passkeys yet.</p>
      )}
      <form onSubmit={onAdd}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="passkey-name">Passkey name</FieldLabel>
            <Input
              id="passkey-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. MacBook"
            />
          </Field>
          {error && <FieldError>{error}</FieldError>}
          <Button type="submit" disabled={pending}>
            {pending ? "Adding…" : "Add passkey"}
          </Button>
        </FieldGroup>
      </form>
    </FieldGroup>
  );
}
