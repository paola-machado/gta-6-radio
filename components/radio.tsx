'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { VisuallyHidden } from '../design-system/visually-hidden.tsx';
import { createPlayer } from '../lib/player.ts';
import { createRadio } from '../lib/radio.ts';
import { defaultStationId, stations } from '../lib/stations.ts';
import { Menu } from './menu.tsx';
import { NowPlaying } from './now-playing.tsx';
import styles from './radio.module.scss';
import { Screen } from './screen.tsx';

export function Radio() {
  const [radio] = useState(() => createRadio({ stations, defaultStationId, createPlayer }));
  const state = useSyncExternalStore(radio.subscribe, radio.getState);
  const { station, broadcast, announcement } = state;
  const { title } = broadcast.current;

  useEffect(() => radio.start(), [radio]);

  useEffect(() => {
    document.documentElement.style.setProperty('--station', station.color);
  }, [station]);

  useEffect(() => {
    document.title = `${title}, ${station.name}`;
  }, [title, station]);

  return (
    <>
      <section className={styles.receiver} aria-labelledby="station-name">
        <NowPlaying radio={radio} state={state} />
        <Screen radio={radio} state={state} />
      </section>
      <Menu radio={radio} state={state} />
      <VisuallyHidden className={styles.announcement} role="status">
        {announcement}
      </VisuallyHidden>
    </>
  );
}
