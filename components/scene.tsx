import styles from './scene.module.scss';

export function Scene() {
  return (
    <div className={styles.scene} aria-hidden="true">
      <span className={styles.glow} />
      <span className={styles.back} />
      <span className={styles.side} />
      <span className={styles.front} />
    </div>
  );
}
