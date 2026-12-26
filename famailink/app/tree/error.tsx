"use client";
export default function TreeError({ reset }: { reset: () => void }) {
  return (
    <main className="shell">
      <h1>Family Tree</h1>
      <p role="alert">We couldn’t load the family tree. Your family links haven’t changed.</p>
      <button className="primary-button" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
