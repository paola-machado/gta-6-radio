import { Button } from '../design-system/button.tsx';
import { Icon } from '../design-system/icon.tsx';
import { VisuallyHidden } from '../design-system/visually-hidden.tsx';
import styles from './controls.module.scss';
import { PlaylistButton } from './playlist-button.tsx';
import type { RadioProps } from './radio-props.ts';

export function Controls({ radio, state }: RadioProps) {
  const { isPlaying, broadcast } = state;
  return (
    <div className={styles.controls}>
      <div className={styles.transport}>
        <Button onClick={() => radio.step(-1)}>
          <Icon name="previous" />
          <span>
            Back <VisuallyHidden>one station</VisuallyHidden>
          </span>
        </Button>
        <Button className={styles.play} isPrimary onClick={isPlaying ? radio.pause : radio.play}>
          <Icon name={isPlaying ? 'pause' : 'play'} />
          <span>{isPlaying ? 'Pause' : 'Play'}</span>
        </Button>
        <Button onClick={() => radio.step(1)}>
          <span>
            Next <VisuallyHidden>station</VisuallyHidden>
          </span>
          <Icon name="next" />
        </Button>
      </div>
      <PlaylistButton radio={radio} track={broadcast.current} />
    </div>
  );
}
