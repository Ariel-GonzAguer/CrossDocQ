export const Footer = () => {
  return (
    <footer className="border-t border-rule">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-5 font-mono text-[10px] tracking-[0.16em] text-faint sm:px-6">
        <span>CROSSDOC · CONTEXTMAXXING COMPETITION ENTRY</span>
        <span className="flex items-center gap-4">
          <span className="hidden sm:inline">
            ONE REQUEST · NO CHUNKING · NO RAG
          </span>
          <a
            href="https://subq.ai/contextmax"
            target="_blank"
            rel="noreferrer"
            className="transition hover:text-ink"
          >
            #BUILTWITHSAVANT #CONTEST
          </a>
        </span>
      </div>
    </footer>
  );
};
