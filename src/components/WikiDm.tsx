// The DM section's first page (src/dmTopics.ts): what you're doing → its topics, each with how many pages it has.
import { DM_GROUPS } from "../dmTopics";
import type { WikiEntry } from "../wiki";

export function DmTopics({ entries, onPick }: { entries: WikiEntry[]; onPick: (topic: string) => void }) {
  return (
    <>
      {DM_GROUPS.map((g) => (
        <section key={g.title}>
          <h2 className="hero-label wiki-label">{g.title}</h2>
          <div className="dm-topics">
            {g.topics.map((t) => (
              <button key={t.id} type="button" className="dm-topic" onClick={() => onPick(t.id)}>
                <strong>{t.name}</strong>
                <small className="muted">{entries.filter((e) => e.tags.includes(t.id)).length}</small>
                <span>{t.desc}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
