"use client";

import {useReviewCounts} from "./ReviewBadges";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { finishNavigation, startNavigation } from "@/lib/navigation-timing";
import { setNavigationDay } from "@/lib/home/navigation-day";
import { NavigationLabel } from "@/components/NavigationLabel";
import { useShareUpdates } from "./useShareUpdates";

type FamailinkChromeProps = {
  active: "home" | "tree" | "conversations" | "coming" | "administration" | "memories";
  username: string;
  personId: string;
  unread?: number;
  highlights?:number;
};

const APP_VERSION = "0.1.0";
const paths={
  home:"M3 10 12 3l9 7v11h-6v-7H9v7H3z",
  conversations:"M3 4h18v13H9l-6 4z",
  memories:"M3 4h18v16H3zM3 17l5-5 4 4 3-3 6 5M15 9h1",
  tree:"M9 3h6v5H9zm3 5v4M5 16v-4h14v4M2 16h6v5H2zm14 0h6v5h-6z",
  coming:"M4 12h1m6.5 0h1m6.5 0h1"
};
function TabIcon({name}:{name:keyof typeof paths}){
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>;
}
const BUILD_LABEL = process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || "local";

function initialsFromUsername(username: string) {
  const parts = username
    .trim()
    .split(/[\s._-]+/)
    .filter(Boolean);
  const initials = parts.slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");
  return initials || "FL";
}

export function BrandMark() {
  return (
    <span className="brand-mark">
      <Image
        src="/brand/logo-arch-tree.png"
        alt=""
        width={3644}
        height={5264}
        className="brand-logo-image"
        priority
      />
    </span>
  );
}

export function FamailinkChrome({ active, username, personId, unread,highlights=0 }: FamailinkChromeProps) {
  function goHome() {
    if (active === "home") return;
    setNavigationDay();
    startNavigation("home");
  }
  const [menuOpen, setMenuOpen] = useState(false);
  const counts=useReviewCounts(personId,active==="home");
  useEffect(() => {
    if (active !== "home" && active !== "memories") finishNavigation(active);
  }, [active]);
  const [badge, setBadge] = useState({ personId, count: 0 });
  useShareUpdates(unread===undefined ? personId : "", async () => {
    const response = await fetch("/api/conversations/unread", { cache: "no-store" });
    if (!response.ok) {
      setBadge({ personId, count: 0 });
      if (response.status === 401 || response.status === 403) return true;
      // Throw to use the hook's exponential backoff instead of retrying every 150 ms.
      throw new Error("unread_unavailable");
    }
    const data = await response.json() as { unread: number };
    setBadge({ personId, count: data.unread });
    return true;
  });
  const total = unread ?? (badge.personId === personId ? badge.count : 0);

  return (
    <>
    <header className="app-chrome">
      <Link className="app-brand" href="/" prefetch={false} onNavigate={goHome}>
        <BrandMark />
        <span>
          <strong>Famailink</strong>
          <small>The Eternal Family Link</small>
        </span>
      </Link>

      <nav className="app-tabs" aria-label="Famailink navigation">
        <Link className={`app-tab${active === "home" ? " is-active" : ""}`} href="/" prefetch={false} onNavigate={goHome} aria-current={active === "home" ? "page" : undefined}>
          <TabIcon name="home"/><NavigationLabel>Home</NavigationLabel>
          {highlights>0&&<span className="nav-unread" aria-label={highlights+" unreviewed highlights"}>{highlights>99?"99+":highlights}</span>}
        </Link>
        <Link className={`app-tab${active === "conversations" ? " is-active" : ""}`} href="/conversations" onNavigate={() => { if (active !== "conversations") startNavigation("conversations"); }} aria-current={active === "conversations" ? "page" : undefined}>
          <TabIcon name="conversations"/><NavigationLabel>Share</NavigationLabel>
          {total>0 && <span className="nav-unread" aria-label={total+" unread messages"}>{total>99?"99+":total}</span>}
        </Link>
        <Link className={`app-tab${active === "memories" ? " is-active" : ""}`} href="/memories" prefetch={false} aria-current={active === "memories" ? "page" : undefined}>
          <TabIcon name="memories"/><NavigationLabel>Memories</NavigationLabel>
          {counts.photos>0&&<span className="nav-unread" aria-label={counts.photos+" unreviewed photos"}>{counts.photos>99?"99+":counts.photos}</span>}
        </Link>
        <Link className={`app-tab${active === "tree" ? " is-active" : ""}`} href="/tree" onNavigate={() => { if (active !== "tree") startNavigation("tree"); }} aria-current={active === "tree" ? "page" : undefined}>
          <TabIcon name="tree"/><NavigationLabel>Family Tree</NavigationLabel>
          {counts.tree>0&&<span className="nav-unread" aria-label={counts.tree+" family requests"}>{counts.tree>99?"99+":counts.tree}</span>}
        </Link>
        <Link className={`app-tab${active === "coming" ? " is-active" : ""}`} href="/coming" onNavigate={() => { if (active !== "coming") startNavigation("coming"); }} aria-current={active === "coming" ? "page" : undefined}>
          <TabIcon name="coming"/><NavigationLabel>Coming</NavigationLabel>
        </Link>
      </nav>

      <div className="account-menu">
        <button
          type="button"
          className="account-trigger"
          aria-label={`${initialsFromUsername(username)} account menu, Settings and sign out`}
          title="Account menu · Settings"
          aria-haspopup="dialog"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((current) => !current)}
        >
          {initialsFromUsername(username)}
        </button>
        {menuOpen ? (
          <div className="account-popout" role="dialog" aria-label="Account and build information">
            <div className="account-popout-head">
              <div>
                <p className="account-name">{username}</p>
                <p className="account-meta">{personId}</p>
              </div>
              <button type="button" className="account-close" aria-label="Close account menu" onClick={() => setMenuOpen(false)}>
                x
              </button>
            </div>
            <p className="account-meta">
              App Version: <strong>{APP_VERSION}</strong>
            </p>
            <p className="account-meta">
              Build: <strong>{BUILD_LABEL}</strong>
            </p>
            <div className="account-actions">
              <Link className="secondary-button" href="/administration" onNavigate={() => { if (active !== "administration") startNavigation("administration"); }} aria-current={active === "administration" ? "location" : undefined} onClick={() => setMenuOpen(false)}>
                <NavigationLabel>Settings</NavigationLabel>
              </Link>
              <a className="secondary-button" href="/administration?section=tutorials">Tutorial mode</a>
              <form action="/api/auth/logout" method="post">
                <button className="secondary-button" type="submit">
                  Sign out
                </button>
              </form>
            </div>
          </div>
        ) : null}
      </div>
    </header>
    {active==="tree"&&counts.tree>0&&<Link href="/family?tab=requests" className="secondary-button">Review family requests ({counts.tree})</Link>}
    </>
  );
}
