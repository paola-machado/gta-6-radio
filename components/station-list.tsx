import { VisuallyHidden } from '../design-system/visually-hidden.tsx';
import { stations } from '../lib/stations.ts';
import type { RadioProps } from './radio-props.ts';
import styles from './station-list.module.scss';

export function StationList({ radio, state }: RadioProps) {
  return (
    <fieldset className={styles.stations}>
      <legend className={styles.heading}>Radio stations</legend>
      <div className={styles.grid}>
        {stations.map(({ id, name, channel, genre }) => (
          <label key={id} className={styles.station}>
            <input
              type="radio"
              name="station"
              value={id}
              checked={id === state.station.id}
              readOnly
              onClick={() => radio.selectStation(id)}
              aria-labelledby={`label-${id}`}
              aria-describedby={`on-air-${id}`}
            />
            <span className={styles.label} id={`label-${id}`}>
              <VisuallyHidden>{channel}</VisuallyHidden> <span className={styles.name}>{name}</span>{' '}
              <VisuallyHidden>{genre}</VisuallyHidden>
            </span>
            <span className={styles.track} id={`on-air-${id}`}>
              {state.onAir[id]}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
