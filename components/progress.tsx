import { useEffect, useRef } from 'react';
import { Button } from '../design-system/button.tsx';
import { Slider } from '../design-system/slider.tsx';
import { formatDuration } from '../lib/duration.ts';
import styles from './progress.module.scss';
import type { RadioProps } from './radio-props.ts';

const releaseEvents = ['change', 'pointerup', 'pointercancel', 'blur'];

export function Progress({ radio, state }: RadioProps) {
  const { broadcast, position, isLive } = state;
  const { duration } = broadcast.current;
  const slider = useRef<HTMLInputElement>(null);

  // React's onChange fires on every step of a drag, so the end of one needs the browser's own events.
  useEffect(() => {
    const input = slider.current;
    if (!input) return;
    for (const type of releaseEvents) input.addEventListener(type, radio.finishScrub);
    return () => {
      for (const type of releaseEvents) input.removeEventListener(type, radio.finishScrub);
    };
  }, [radio]);

  function goLive() {
    slider.current?.focus();
    radio.goLive();
  }

  return (
    <div className={styles.progress}>
      <Slider
        ref={slider}
        aria-label="Song position"
        aria-valuetext={`${formatDuration(position)} of ${formatDuration(duration)}`}
        max={duration}
        value={Math.round(position)}
        onChange={({ target }) => radio.scrub(target.valueAsNumber)}
      />
      <p className={styles.remaining}>{`${formatDuration(duration - position)} left`}</p>
      {!isLive && (
        <Button size="small" onClick={goLive}>
          Back to live
        </Button>
      )}
    </div>
  );
}
