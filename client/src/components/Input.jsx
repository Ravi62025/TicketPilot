import { forwardRef } from "react";

const sizes = {
  sm: "px-3 py-2 text-sm",
  md: "px-4 py-3 text-base",
  lg: "px-5 py-3.5 text-lg",
};

const Input = forwardRef(({ className = "", size = "md", ...props }, ref) => {
  return (
    <input
      ref={ref}
      className={`input ${sizes[size]} ${className}`}
      {...props}
    />
  );
});

Input.displayName = "Input";

export default Input;
