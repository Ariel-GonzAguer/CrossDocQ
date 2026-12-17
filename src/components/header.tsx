import { Link } from 'waku';

export const Header = () => {
  return (
    <header className="border-b border-rule">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-baseline gap-3">
          <span className="grid size-6 place-items-center bg-signal font-mono text-[11px] font-bold text-board">
            CD
          </span>
          <span className="font-mono text-sm tracking-[0.22em] text-ink">
            CROSSDOC
          </span>
          <span className="hidden font-mono text-[10px] tracking-[0.16em] text-faint sm:inline">
            DOCUMENT-SET AUDITOR
          </span>
        </Link>
        <div className="flex items-center gap-5 font-mono text-[10px] tracking-[0.16em] text-faint">
          <span className="hidden md:inline">SUBQ SAVANT · 4M CTX</span>
          <a
            href="https://subq.ai"
            target="_blank"
            rel="noreferrer"
            className="transition hover:text-ink"
          >
            SUBQ.AI ↗
          </a>
        </div>
      </div>
    </header>
  );
};
