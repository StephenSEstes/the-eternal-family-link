"use client";

import { useLinkStatus } from "next/link";
import type { ReactNode } from "react";

export function NavigationLabel({ children }: { children: ReactNode }) {
  const { pending } = useLinkStatus();
  return <span aria-busy={pending}>{children}{pending ? <span role="status"> — Opening…</span> : null}</span>;
}
