import { SegmentedControl } from '../design-system/segmented-control.tsx';
import type { RadioProps } from './radio-props.ts';
import styles from './screen.module.scss';

const versions = [
  { value: 'song', label: 'Song' },
  { value: 'video', label: 'Video' },
] as const;

export function Screen({ radio, state }: RadioProps) {
  const { version, isPlaying, broadcast } = state;
  return (
    <div className={styles.viewer}>
      {broadcast.current.video && (
        <div className={styles.versions}>
          <SegmentedControl
            legend="Version of this song"
            name="version"
            options={versions}
            value={version}
            onChange={radio.changeVersion}
          />
        </div>
      )}
      <div className={styles.screen}>
        <div className={styles.player} ref={radio.setScreen} />
        {!isPlaying && <p className={styles.off}>The radio is off. Pick a station or press Play.</p>}
      </div>
    </div>
  );
}
