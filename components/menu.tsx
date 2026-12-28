import { useState } from 'react';
import { Button } from '../design-system/button.tsx';
import styles from './menu.module.scss';
import type { RadioProps } from './radio-props.ts';
import { StationList } from './station-list.tsx';
import { StatisticsPanel } from './statistics-panel.tsx';

export function Menu({ radio, state }: RadioProps) {
  const [isShowingStatistics, setIsShowingStatistics] = useState(false);

  function toggle() {
    radio.reloadStatistics();
    setIsShowingStatistics(!isShowingStatistics);
  }

  return (
    <div className={styles.menu}>
      <div className={styles.toggle}>
        <Button size="small" onClick={toggle}>
          {isShowingStatistics ? 'Show stations' : 'Show statistics'}
        </Button>
      </div>
      {isShowingStatistics ? (
        <StatisticsPanel statistics={state.statistics} />
      ) : (
        <StationList radio={radio} state={state} />
      )}
    </div>
  );
}
