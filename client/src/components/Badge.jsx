import { forwardRef } from "react";

const variants = {
  default: "border-border text-muted-ink bg-ivory",
  primary: "border-brand-navy/30 text-brand-navy bg-brand-navy/10",
  success: "border-success-border text-success bg-success-tint",
  warning: "border-warning-border text-warning-text bg-warning-tint",
  danger: "border-danger-border text-danger bg-danger-tint",
};

const Badge = forwardRef(({ className = "", variant = "default", children, ...props }, ref) => {
  return (
    <span
      ref={ref}
      className={`badge ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
});

Badge.displayName = "Badge";

export default Badge;
