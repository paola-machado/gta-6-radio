import type { ComponentProps } from 'react';
import styles from './button.module.scss';
import { joinClassNames } from './class-names.ts';

interface ButtonProps extends ComponentProps<'button'> {
  size?: 'small' | 'medium';
  isPrimary?: boolean;
}

export function Button({ size = 'medium', isPrimary = false, className, children, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={joinClassNames(styles.button, styles[size], isPrimary && styles.primary, className)}
      {...props}
    >
      <span className={styles.content}>{children}</span>
    </button>
  );
}
