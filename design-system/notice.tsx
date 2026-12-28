import styles from './notice.module.scss';

export function Notice({ text }: { text: string }) {
  return (
    <p className={styles.notice} role="alert">
      {text}
    </p>
  );
}
