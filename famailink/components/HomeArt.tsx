const symbols = {
    plus: <><path d="M12 5v14M5 12h14"/></>,
    next: <><path d="m9 6 6 6-6 6"/></>,
    birthday: <><path d="M3 20h18M4 20v-8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8M4 14q2 4 4 0 2 4 4 0 2 4 4 0 2 4 4 0M8 10V7m4 3V6m4 4V7M8 4v-.5M12 3v-.5M16 4v-.5"/></>,
    anniversary: <><path d="M12 21 4 13C-2 6 7 0 12 7c5-7 14-1 8 6Z"/><path d="M6 10q0-2 2-2"/></>,
    event: <><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M8 14h2m4 0h2m-8 3h2"/></>,
    people: <><circle cx="9" cy="8" r="4"/><path d="M2 21v-2a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v2m0-17a4 4 0 0 1 0 8m2 2q4 1 4 7"/></>,
    speaker: <><path d="M4 9h5l11-5v16L9 15H4a3 3 0 0 1 0-6Zm5 0v6m-4 0 2 6h3l-1-6"/></>
  };

export function HomeIcon({ kind, size = 18 }: { kind: keyof typeof symbols; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{symbols[kind]}</svg>;
}

export function Hills() {
    const trees = (x: number, y: number, s: number) => <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M0 0v-38" stroke="currentColor" strokeWidth="3"/><path d="M0-61 -10-39 -6-39 -15-22 -10-22 -19-6 19-6 10-22 15-22 6-39 10-39Z" fill="currentColor"/></g>;
    return <svg viewBox="0 0 630 160" aria-hidden="true">
      <circle cx="417" cy="64" r="40" fill="light-dark(#ffda94,#ffe8b4)"/>
      <path d="M175 56h85q-2-8-16-7c-6-20-33-20-41-3q-23-4-28 10M449 36h92q-4-8-18-7c-6-17-27-16-35-4q-28-6-39 11" fill="light-dark(#f9fffa,#6b8d96)" opacity=".8"/>
      <path d="M72 124 217 77 241 83 309 44 358 79 382 67 459 96 553 42 630 70V160H72Z" fill="light-dark(#a1d1cd,#426871)"/>
      <path d="m266 69 43-25 36 26-32-12-9 7-4-7zM516 63l37-21 35 13-21-2-10 5-10-5Z" fill="light-dark(#edf9f5,#9bbdc1)"/>
      <path d="M140 121Q253 58 366 96T630 64V160H140Z" fill="light-dark(#6ab6ae,#305a67)"/>
      <path d="M170 112h460v48H170Z" fill="light-dark(#a9deda,#4d8086)"/>
      <path d="M378 119h48m-40 6h53m-45 7h23m-69 8h64m-143-21h44" stroke="light-dark(#fbf2ca,#aabca6)" strokeLinecap="round" strokeWidth="2"/>
      <path d="M105 123Q199 64 374 124Q309 126 262 160H105Z" fill="light-dark(#48928a,#204854)"/>
      <path d="M630 80Q531 89 422 127L489 142 630 160Z" fill="light-dark(#5e9a75,#375a55)"/>
      <g style={{ color: "light-dark(#35776f,#183a43)" }}>{trees(588,105,1.28)}{trees(560,107,.99)}{trees(464,117,.63)}{trees(273,111,.65)}{trees(296,112,.43)}</g>
      <path d="M478 119V92l16-14 17 14v27Z" fill="#ffe5ae"/><path d="M511 92h32v27h-32Z" fill="#edb976"/><path d="M530 81V70h6v14" fill="#924f40"/><path d="m473 94 21-20h36l18 20h-37l-17-15-15 15Z" fill="#ad5945"/><path d="M490 119v-16h9v16m20-18h7v8h-7zm11 0h7v8h-7z" fill="#385561"/>
      <path d="M630 99Q579 100 521 126T283 160H630Z" fill="light-dark(#286d68,#173942)"/>
      <g style={{ color: "light-dark(#195951,#102f38)" }}>{trees(603,148,1.83)}{trees(562,156,1.16)}{trees(527,159,.79)}{trees(626,152,1.31)}</g>
      <path d="M332 29q6-1 10 5 2-6 9-7m-2 17q4-1 7 3 2-5 7-5" stroke="light-dark(#427a78,#c8e7df)" strokeWidth="1.8" fill="none" strokeLinecap="round"/>
    </svg>;
  }
