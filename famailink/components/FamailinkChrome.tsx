"use client";

import { Tutorial } from "./Tutorial";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { NavigationLabel } from "@/components/NavigationLabel";
import { useShareUpdates } from "./useShareUpdates";

type FamailinkChromeProps = {
  active: "home" | "tree" | "conversations" | "coming" | "administration";
  username: string;
  personId: string;
  unread?: number;
};

const APP_VERSION = "0.1.0";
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

export function FamailinkChrome({ active, username, personId, unread }: FamailinkChromeProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [count,setCount] = useState(0);
  useShareUpdates(unread===undefined ? personId : "", async () => {
    const response = await fetch("/api/conversations/circles",{cache:"no-store"});
    if (!response.ok) { setCount(0); return false; }
    const data = await response.json() as {circles:{unreadCount:number}[]};
    setCount(data.circles.reduce((sum,c)=>sum+c.unreadCount,0));
    return true;
  });
  const total = unread ?? count;

  return (
    <>
    <header className="app-chrome">
      <Link className="app-brand" href="/">
        <BrandMark />
        <span>
          <strong>Famailink</strong>
          <small>The Eternal Family Link</small>
        </span>
      </Link>

      <nav className="app-tabs" aria-label="Famailink navigation">
        <Link className={`app-tab${active === "home" ? " is-active" : ""}`} href="/" aria-current={active === "home" ? "page" : undefined}>
          <NavigationLabel>Home</NavigationLabel>
        </Link>
        <Link className={`app-tab${active === "conversations" ? " is-active" : ""}`} href="/conversations" aria-current={active === "conversations" ? "page" : undefined}>
          <NavigationLabel>Share</NavigationLabel>
          {total>0 && <span className="nav-unread" aria-label={total+" unread messages"}>{total>99?"99+":total}</span>}
        </Link>
        <Link className={`app-tab${active === "tree" ? " is-active" : ""}`} href="/tree" aria-current={active === "tree" ? "page" : undefined}>
          <NavigationLabel>Family Tree</NavigationLabel>
        </Link>
        <Link className={`app-tab${active === "coming" ? " is-active" : ""}`} href="/coming" aria-current={active === "coming" ? "page" : undefined}>
          <NavigationLabel>Coming</NavigationLabel>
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
              <Link className="secondary-button" href="/administration" aria-current={active === "administration" ? "location" : undefined} onClick={() => setMenuOpen(false)}>
                <NavigationLabel>Settings</NavigationLabel>
              </Link>
              <button className="secondary-button" onClick={()=>window.location.assign("/?tour=all")}>Start tutorial</button>
              {["home","conversations","tree"].includes(active) && <a className="secondary-button" href="?tour=section">Tour this page</a>}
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
    {active!=="conversations" && <Tutorial page={active}/>}
    </>
  );
}
