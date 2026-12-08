import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../lib/cn';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'quiet';
  children: ReactNode;
}

export function Button({ variant = 'secondary', className, children, ...props }: ButtonProps) {
  return (
    <button
      type={props.type ?? 'button'}
      className={cn('btn', `btn-${variant}`, className)}
      {...props}
    >
      {children}
    </button>
  );
}
