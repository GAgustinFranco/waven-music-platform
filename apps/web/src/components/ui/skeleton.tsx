import { cn } from 'cn';

interface SkeletonProps extends React.ComponentProps<'div'> {
  /** A light sweep instead of the pulse; it stands still under reduced motion. */
  shimmer?: boolean;
}

function Skeleton({ className, shimmer = false, children, ...props }: SkeletonProps) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        'rounded-md bg-muted',
        shimmer ? 'relative isolate overflow-hidden' : 'animate-pulse',
        className,
      )}
      {...props}
    >
      {shimmer ? (
        <span
          aria-hidden="true"
          className="via-foreground/8 pointer-events-none absolute inset-0 hidden bg-linear-to-r from-transparent to-transparent motion-safe:block motion-safe:animate-shimmer"
        />
      ) : null}
      {children}
    </div>
  );
}

export { Skeleton };
