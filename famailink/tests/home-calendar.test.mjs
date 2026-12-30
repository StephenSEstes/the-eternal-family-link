import { expect, it } from "vitest";
import { milestonesFor, parseItem, todayInZone, addDays } from "@/lib/home/calendar";

const today = "2026-12-20";
const person = (id, extra = {}) => ({
  id, name: id, subscribed: true, canVitals: true, birthDate: "1990-12-20", relation: "Relative", ...extra,
});
const couple = { first: "a", second: "b", date: "1999-01-18" };
const dates = (profiles, pairs = [], deceased = []) => milestonesFor(today, "me", profiles, pairs, new Set(deceased));

it("uses 30 local dates including today through day 29 across New Year", () => {
  const output = dates([person("tomorrow", { birthDate: "1980-01-18" }), person("today"),
    person("late", { birthDate: "1980-01-19" }), person("yesterday", { birthDate: "1980-12-19" }),
    person("bad", { birthDate: "2000-13-01" }), person("me")]);
  expect(output.map(m => m.date)).toEqual([today, "2027-01-18"]);
  expect(output[1].info).toContain("47");
  expect(todayInZone("America/Denver", new Date("2026-12-20T02:00Z"))).toBe("2026-12-19");
  expect(addDays("2027-03-10", 5)).toBe("2027-03-15");
});
it("skips missing or invalid dates, observes actual leap days and avoids claiming a deceased person's age", () => {
  expect(dates([person("a", { birthDate: "" }),person("b",{birthDate:"2001-02-29"})],[{...couple,date:""}])).toEqual([]);
  const leap = year => milestonesFor(year + "-02-14","me",[person("a",{ birthDate:"2000-02-29" })],[],new Set());
  expect(leap("2028")[0].date).toBe("2028-02-29");
  expect(leap("2027")).toEqual([]);
  expect(dates([person("a")],[],["a"])[0].info).not.toContain("Turns");
});
it("requires a subscription and Vitals for a birthday, both Vitals grants and at least one subscription per couple", () => {
  const b = person("b", { subscribed: false });
  const visible = dates([person("a"),b], [couple, { ...couple,first:"b",second:"a" }]);
  expect(visible.map(m=>m.kind)).toEqual(["birthday","anniversary"]);
  expect(JSON.stringify(visible)).not.toContain("birthDate");
  expect(dates([person("a",{canVitals:false}),b],[couple])).toEqual([]);
  expect(dates([person("a",{subscribed:false}),b],[couple])).toEqual([]);
  expect(dates([person("a"),person("b",{canVitals:false})],[couple])).toHaveLength(1);
  expect(dates([person("a")],[couple])).toHaveLength(1);
  expect(dates([person("me"),b],[{...couple,first:"me"}])).toEqual([]);
});
it("accepts only bounded event data or a nonempty announcement", () => {
  const item={ id:crypto.randomUUID(), kind:"event",groupId:"g", title:" Dinner ", date: "2027-01-18", time:"18:30" };
  expect(parseItem(item,today).title).toBe("Dinner");
  expect(parseItem({...item,date:"2028-02-29"},today).date).toBe("2028-02-29");
  for (const invalid of [{id:"1"},{groupId:""},{title:" "},{date:"2027-02-29"},{date:"2026-12-19"},
    {date:"2026-12-32"},{time:"24:00"},{text:".".repeat(501)},{kind:"announcement"},{kind:"unknown"}]) {
    expect(parseItem({...item,...invalid},today)).toBeNull();
  }
  expect(parseItem({...item,kind:"announcement",text:"News"},today)).toBeNull();
});
