/**
 * An expression (a comparison or an equation such as "J = 3.4" or "35.1 HRC < 45 HRC") shown as one
 * unit: the text is already a single LTR isolate (format.ts), and this span keeps it on one line.
 */
import type { HTMLAttributes } from 'react';

export function Expr({ className = '', ...rest }: HTMLAttributes<HTMLSpanElement>) {
  return <span {...rest} className={`num whitespace-nowrap ${className}`} />;
}
