import { forwardRef } from "react";

const sizes = {
  sm: "px-3 py-2 text-sm",
  md: "px-4 py-3 text-base",
  lg: "px-5 py-3.5 text-lg",
};

const Select = forwardRef(({ className = "", size = "md", children, ...props }, ref) => {
  return (
    <select
      ref={ref}
      className={`input ${sizes[size]} ${className} appearance-none cursor-pointer`}
      {...props}
    >
      {children}
    </select>
  );
});

Select.displayName = "Select";

export default Select;
