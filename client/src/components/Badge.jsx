import { forwardRef } from "react";

const variants = {
  default: "border-slate-200 text-slate-600 bg-slate-100",
  primary: "border-indigo-100 text-indigo-700 bg-indigo-50",
  success: "border-green-100 text-green-700 bg-green-50",
  warning: "border-amber-100 text-amber-700 bg-amber-50",
  danger: "border-red-100 text-red-700 bg-red-50",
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
