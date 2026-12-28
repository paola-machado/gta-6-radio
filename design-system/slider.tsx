import type { ComponentProps, CSSProperties } from 'react';
import { joinClassNames } from './class-names.ts';
import styles from './slider.module.scss';

interface SliderProps extends ComponentProps<'input'> {
  value: number;
  max: number;
}

export function Slider({ value, max, className, ...props }: SliderProps) {
  const fill = { '--fill': `${(value / max) * 100}%` } as CSSProperties;
  return (
    <input
      type="range"
      min={0}
      max={max}
      value={value}
      className={joinClassNames(styles.slider, className)}
      style={fill}
      {...props}
    />
  );
}
