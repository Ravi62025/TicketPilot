import { forwardRef } from "react";

const Skeleton = forwardRef(
  ({ className = "", width = "100%", height = "1rem", ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={`skeleton ${className}`}
        style={{ width, height }}
        {...props}
        aria-busy="true"
      />
    );
  }
);

Skeleton.displayName = "Skeleton";

export default Skeleton;
