import { AuditBoard } from '../components/audit-board';
import { subqConfig } from '../lib/subq';

export default async function HomePage() {
  const config = subqConfig();

  return (
    <div>
      <title>CrossDoc · global consistency audit for document sets</title>
      <h1 className="sr-only">
        CrossDoc: global consistency audit for entire document sets
      </h1>
      <p className="max-w-[110ch] text-sm leading-snug text-muted">
        One request over the <span className="text-signal">whole document set</span>
        : contradictions, broken cross-references and stale rules, each citation
        verified against the source.
      </p>

      <AuditBoard hasKey={config.hasKey} model={config.model} />
    </div>
  );
}

export const getConfig = async () => {
  return {
    render: 'dynamic',
  } as const;
};
