"use client";

import { useRouter } from "next/navigation";

import { setActiveHouseholdCookie } from "~/lib/household-cookie";

export function HouseholdSwitcher(props: {
  households: { id: string; name: string }[];
  activeId: string;
}) {
  const router = useRouter();

  if (props.households.length < 2) return null;

  return (
    <select
      aria-label="Household"
      className="border-input h-9 rounded-md border bg-transparent px-3 text-sm"
      value={props.activeId}
      onChange={(event) => {
        setActiveHouseholdCookie(event.target.value);
        router.refresh();
      }}
    >
      {props.households.map((household) => (
        <option key={household.id} value={household.id}>
          {household.name}
        </option>
      ))}
    </select>
  );
}
