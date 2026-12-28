import type { ComponentProps } from 'react';
import { joinClassNames } from './class-names.ts';
import styles from './visually-hidden.module.scss';

export function VisuallyHidden({ className, ...props }: ComponentProps<'span'>) {
  return <span className={joinClassNames(styles.hidden, className)} {...props} />;
}
