import { connection } from 'next/server';
import { RadioLoader } from '../components/radio-loader.tsx';
import { Scene } from '../components/scene.tsx';
import styles from './page.module.scss';

export default async function Page() {
  await connection();
  return (
    <>
      <Scene />
      <header className={styles.header}>
        <h1>
          <img className={styles.logo} src="/logo.png" alt="GTA 6 radio" width={262} height={200} />
        </h1>
      </header>
      <main className={styles.main}>
        <RadioLoader />
      </main>
      <noscript>GTA 6 radio needs JavaScript to run.</noscript>
    </>
  );
}
