import styles from './icon.module.scss';

const paths = {
  previous: 'M4 4h4v16H4zM20 4v16L8 12z',
  next: 'M16 4h4v16h-4zM4 4v16l12-8z',
  play: 'M5 3v18l15-9z',
  pause: 'M5 3h5v18H5zM14 3h5v18h-5z',
  addToList: 'M3 5h12v3H3zM3 11h12v3H3zM3 17h7v3H3zM17 11h3v4h4v3h-4v4h-3v-4h-4v-3h4z',
};

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
