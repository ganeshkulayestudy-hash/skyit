const paths: Record<string, string> = {
  inbox: "M3 13l3-8h12l3 8v6H3v-6zm0 0h5l1 2h6l1-2h5",
  news: "M5 4h12a2 2 0 012 2v13H7a2 2 0 01-2-2V4zm0 0v13a2 2 0 002 2M9 8h6M9 12h6M9 16h3",
  mic: "M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v4M9 21h6",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A15 15 0 013 6a2 2 0 012-2z",
  chart: "M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3",
  doc: "M7 3h8l4 4v14H7V3zm8 0v4h4M10 12h6M10 16h6",
  ticket: "M4 8a2 2 0 002-2h12a2 2 0 002 2v2a2 2 0 000 4v2a2 2 0 00-2 2H6a2 2 0 00-2-2v-2a2 2 0 000-4V8zM14 6v12",
  people: "M9 11a3 3 0 100-6 3 3 0 000 6zM3 20a6 6 0 0112 0M17 11a2.5 2.5 0 100-5M21 19a5 5 0 00-4-4.9",
  id: "M3 6h18v12H3V6zm5 6a2 2 0 100-4 2 2 0 000 4zm-3 4a3 3 0 016 0M14 10h5M14 14h4",
  desk: "M3 7h18v4H3V7zm2 4v9m14-9v9M9 15h6",
  bell: "M6 17V11a6 6 0 1112 0v6l2 2H4l2-2zM10 21h4",
  book: "M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3V4zm0 13a3 3 0 013-3h11M9 8h6",
  box: "M3 7l9-4 9 4v10l-9 4-9-4V7zm0 0l9 4m0 0l9-4m-9 4v10",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3zm-3 9l2 2 4-4",
  bolt: "M13 3L5 13h6l-1 8 8-10h-6l1-8z",
  lock: "M6 11h12v9H6v-9zm2 0V8a4 4 0 118 0v3",
  server: "M4 5h16v5H4V5zm0 9h16v5H4v-5zM8 7.5h.01M8 16.5h.01",
  spark: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3zM19 17l.8 2.2L22 20l-2.2.8L19 23l-.8-2.2L16 20l2.2-.8L19 17z",
  arrow: "M5 12h14m-6-6l6 6-6 6",
  check: "M5 12l4 4 10-10",
  pin: "M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11zm0-8.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z",
  mail: "M4 6h16a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V7a1 1 0 011-1zm0 1l8 6 8-6",
  menu: "M4 7h16M4 12h16M4 17h16",
};

export function Icon({ name, className = "h-5 w-5" }: { name: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d={paths[name] ?? paths.spark} />
    </svg>
  );
}
