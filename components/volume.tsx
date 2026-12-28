import { Slider } from '../design-system/slider.tsx';
import type { RadioProps } from './radio-props.ts';
import styles from './volume.module.scss';

export function Volume({ radio, state }: RadioProps) {
  const { volume } = state;
  return (
    <label className={styles.volume}>
      <span>Volume</span>
      <Slider
        id="volume"
        max={100}
        step={5}
        value={volume}
        onChange={({ target }) => radio.changeVolume(target.valueAsNumber)}
      />
      <output className={styles.value} htmlFor="volume">
        {`${volume}%`}
      </output>
    </label>
  );
}
