import { stations } from '../lib/stations.ts';
import { formatListening, summarize, type RankingEntry, type Statistics, type Summary } from '../lib/statistics.ts';
import styles from './statistics-panel.module.scss';

const emptyText = 'Nothing here yet. Play a station and your favorites will show up.';
const privacyText = 'Saved only in this browser.';

function describeSummary({ since, total }: Summary) {
  if (total === 0 || since === undefined) return `${emptyText} ${privacyText}`;
  const date = new Date(since).toLocaleDateString('en', { dateStyle: 'long' });
  return `Listening time: ${formatListening(total)} since ${date}. ${privacyText}`;
}

function Ranking({ title, entries }: { title: string; entries: RankingEntry[] }) {
  return (
    <div className={styles.ranking}>
      <h3 className={styles.rankingTitle}>{title}</h3>
      <ol className={styles.list} role="list">
        {entries.map(({ name, artist, time }) => (
          <li key={JSON.stringify([name, artist])} className={styles.item}>
            <span className={styles.name}>
              {name} {artist && <span className={styles.artist}>{artist}</span>}
            </span>{' '}
            <span className={styles.time}>{formatListening(time)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function StatisticsPanel({ statistics }: { statistics: Statistics }) {
  const summary = summarize(statistics, stations);
  return (
    <section className={styles.statistics} aria-labelledby="statistics-title">
      <h2 className={styles.title} id="statistics-title">
        Your statistics
      </h2>
      <p className={styles.summary}>{describeSummary(summary)}</p>
      {summary.total > 0 && (
        <div className={styles.rankings}>
          <Ranking title="Songs" entries={summary.songs} />
          <Ranking title="Stations" entries={summary.stations} />
          <Ranking title="Artists" entries={summary.artists} />
        </div>
      )}
    </section>
  );
}
