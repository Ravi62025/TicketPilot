import { forwardRef } from "react";

const EmptyState = forwardRef(
  ({ className, icon, title, description, action, ...props }, ref) => {
    return (
      <div ref={ref} className={`flex flex-col items-center justify-center py-12 text-center ${className}`} {...props}>
        {icon && <div className="mb-4 text-slate-300">{icon}</div>}
        {title && (
          <h3 className="text-lg font-semibold text-brand-text">{title}</h3>
        )}
        {description && (
          <p className="mt-1 text-slate-500 max-w-sm mx-auto">{description}</p>
        )}
        {action && <div className="mt-6">{action}</div>}
      </div>
    );
  }
);

EmptyState.displayName = "EmptyState";

export default EmptyState;
