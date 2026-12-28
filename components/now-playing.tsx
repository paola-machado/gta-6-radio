import { Notice } from '../design-system/notice.tsx';
import { Controls } from './controls.tsx';
import styles from './now-playing.module.scss';
import { Progress } from './progress.tsx';
import type { RadioProps } from './radio-props.ts';
import { Volume } from './volume.tsx';

export function NowPlaying({ radio, state }: RadioProps) {
  const { station, broadcast, message } = state;
  const { title, artist } = broadcast.current;
  return (
    <div className={styles.nowPlaying}>
      <h2 className={styles.station} id="station-name">
        {station.name}
      </h2>
      <p className={styles.genre}>{`${station.genre}, channel ${station.channel}`}</p>
      <p className={styles.title}>{title}</p>
      <p>{artist}</p>
      <Progress radio={radio} state={state} />
      <Controls radio={radio} state={state} />
      <Volume radio={radio} state={state} />
      <Notice text={message} />
    </div>
  );
}
