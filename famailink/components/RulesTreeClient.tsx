"use client";
import Link from "next/link";
import { FamailinkChrome } from "./FamailinkChrome";
import { Sharing } from "./Sharing";

export function RulesTreeClient({session}:{session:{username:string;personId:string}}) {
  return <main className="shell">
    <FamailinkChrome active="administration" {...session}/>
    <section className="fl-settings">
      <Link className="fl-return" href="/administration?section=access">‹ Access & Sharing</Link>
      <h1>Rules Tree</h1>
      <Sharing view="rules"/>
    </section>
  </main>;
}
