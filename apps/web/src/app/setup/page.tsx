"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";

import { Button } from "@family/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@family/ui/field";
import { Input } from "@family/ui/input";

import { setActiveHouseholdCookie } from "~/lib/household-cookie";
import { useTRPC } from "~/trpc/react";

const timeZones = Intl.supportedValuesOf("timeZone");

export default function SetupPage() {
  const router = useRouter();
  const trpc = useTRPC();
  const [name, setName] = useState("");
  const [timeZone, setTimeZone] = useState(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
  );

  const createHousehold = useMutation(trpc.household.create.mutationOptions());

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    createHousehold.mutate(
      { name, timeZone },
      {
        onSuccess: (household) => {
          setActiveHouseholdCookie(household.id);
          router.push("/");
          router.refresh();
        },
      },
    );
  }

  return (
    <main className="container flex min-h-screen max-w-sm flex-col justify-center gap-6">
      <h1 className="text-2xl font-bold">Set up your Household</h1>
      <form onSubmit={onSubmit}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="household-name">Household name</FieldLabel>
            <Input
              id="household-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="time-zone">Time zone</FieldLabel>
            <select
              id="time-zone"
              className="border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm"
              value={timeZone}
              onChange={(event) => setTimeZone(event.target.value)}
            >
              {timeZones.map((zone) => (
                <option key={zone} value={zone}>
                  {zone}
                </option>
              ))}
            </select>
          </Field>
          {createHousehold.isError && (
            <FieldError>{createHousehold.error.message}</FieldError>
          )}
          <Button type="submit" disabled={createHousehold.isPending}>
            {createHousehold.isPending ? "Creating…" : "Create Household"}
          </Button>
        </FieldGroup>
      </form>
    </main>
  );
}
