"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";

import { Button } from "@family/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
} from "@family/ui/field";
import { Input } from "@family/ui/input";

import { useTRPC } from "~/trpc/react";

const timeZones = Intl.supportedValuesOf("timeZone");

export function HouseholdSettingsForm(props: {
  household: { name: string; timeZone: string };
}) {
  const router = useRouter();
  const trpc = useTRPC();
  const [name, setName] = useState(props.household.name);
  const [timeZone, setTimeZone] = useState(props.household.timeZone);

  const updateHousehold = useMutation(
    trpc.household.update.mutationOptions({
      onSuccess: () => router.refresh(),
    }),
  );

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        updateHousehold.mutate({ name, timeZone });
      }}
    >
      <FieldGroup>
        <FieldLegend variant="label">Household settings</FieldLegend>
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
          <FieldLabel htmlFor="household-time-zone">Time zone</FieldLabel>
          <select
            id="household-time-zone"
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
        {updateHousehold.isError && (
          <FieldError>{updateHousehold.error.message}</FieldError>
        )}
        <Button type="submit" disabled={updateHousehold.isPending}>
          {updateHousehold.isPending ? "Saving…" : "Save"}
        </Button>
      </FieldGroup>
    </form>
  );
}
