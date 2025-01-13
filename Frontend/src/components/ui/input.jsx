import * as React from 'react';
import { cn } from '@/lib/utils';

const Input = React.forwardRef(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        'flex h-[44px] w-full rounded-md bg-white px-3 py-2 text-base',
        'border-none outline-none ring-0',
        'placeholder:text-gray-500',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'dark:bg-gray-950 dark:placeholder:text-gray-400',
        'focus:outline-none focus:ring-0 focus:border-none',
        'focus-visible:outline-none focus-visible:ring-0 focus-visible:border-none',
        className
      )}
      ref={ref}
      {...props}
    />
  );
});

Input.displayName = 'Input';

export { Input };
