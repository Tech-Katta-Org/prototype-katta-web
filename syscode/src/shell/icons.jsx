// Why one set of paths: every control has the same stroke weight, and no icon package is needed
const PATHS = {
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.8 1.8M17.2 17.2L19 19M19 5l-1.8 1.8M6.8 17.2L5 19',
  moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z',
  flame: 'M12 3c1 4 6 5.5 6 11a6 6 0 0 1-12 0c0-2.5 1-4 2.5-5 0 2 1 3 2 3C10 9 10 6 12 3Z',
  check: 'M4 12.5l5 5L20 6.5',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM20 20l-4-4',
  shuffle: 'M3 6h4l10 12h4M3 18h4l3-3.6M14 9.6L17 6h4M18 3l3 3-3 3M18 15l3 3-3 3',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  play: 'M7 5l11 7-11 7Z',
  stop: 'M7 7h10v10H7Z',
  mark: 'M7 4h10v16l-5-4-5 4Z',
  filter: 'M4 5h16l-6 7v6l-4 2v-8Z',
  sort: 'M8 5v14M4 9l4-4 4 4M16 19V5M12 15l4 4 4-4',
  cal: 'M5 5h14v15H5ZM5 10h14M9 3v4M15 3v4',
  x: 'M6 6l12 12M18 6L6 18',
  list: 'M4 6h16M4 12h16M4 18h10',
  text: 'M5 7h14M5 12h14M5 17h9',
  up: 'M12 19V6M6 11l6-6 6 6M5 21h14',
  clock: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM12 8v4l3 2',
  layout: 'M4 5h16v14H4ZM11 5v14M11 13h9',
  max: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  min: 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5',
  flask: 'M9 4h6M10 4v5l-5 9a1 1 0 0 0 1 2h12a1 1 0 0 0 1-2l-5-9V4',
  down: 'M5 9l7 7 7-7',
  undo: 'M9 7L4 12l5 5M4 12h11a5 5 0 0 1 0 10h-2',
  redo: 'M15 7l5 5-5 5M20 12H9a5 5 0 0 0 0 10h2',
  link: 'M7 17L17 7M9 7h8v8',
  fit: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M9 9h6v6H9Z',
  plus: 'M12 5v14M5 12h14',
  zone: 'M4 4h4M10 4h4M16 4h4v4M20 10v4M20 16v4h-4M14 20h-4M8 20H4v-4M4 14v-4M4 8V4',
  tidy: 'M4 9h5v6H4ZM15 4h5v5h-5ZM15 15h5v5h-5ZM9 12h3M12 6.5v11M12 6.5h3M12 17.5h3',
  warn: 'M12 4l9 16H3ZM12 10v5M12 17.2v.3',
  trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',
  person: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 20c1-4 4-6 8-6s7 2 8 6',
}

// Why hidden from readers: the control around an icon carries the name
export const Icon = ({ name }) => (
  <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
)

// Why our own shape: two offset isometric cubes, nobody else's logo
export const Mark = () => (
  <svg className="mark" viewBox="0 0 28 24" aria-hidden="true">
    <path d="M9 2l7 4v8l-7 4-7-4V6ZM2 6l7 4 7-4M9 10v8" />
    <path d="M19 9l7 4v6l-7 4-7-4v-1.5M26 13l-7 4-3-1.7M19 17v6" />
  </svg>
)
