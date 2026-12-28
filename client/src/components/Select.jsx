import { forwardRef } from "react";
import { ChevronDown } from "lucide-react";

const sizes = {
  sm: "px-3 py-2 text-sm",
  md: "px-4 py-3 text-base",
  lg: "px-5 py-3.5 text-lg",
};

const Select = forwardRef(({ className = "", size = "md", children, ...props }, ref) => {
  return (
    <div className="relative w-full">
      <select
        ref={ref}
        className={`input ${sizes[size]} ${className} appearance-none cursor-pointer pr-10`}
        {...props}
      >
        {children}
      </select>
      <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
        <ChevronDown className="h-4 w-4 text-slate-400" />
      </div>
    </div>
  );
});

Select.displayName = "Select";

export default Select;
