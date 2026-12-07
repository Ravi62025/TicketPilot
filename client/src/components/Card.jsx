import { forwardRef } from "react";

const Card = forwardRef(
  ({ className = "", children, header, footer, ...props }, ref) => {
    return (
      <div ref={ref} className={`card ${className}`} {...props}>
        {header && <div className="card-header">{header}</div>}
        <div className="card-body">{children}</div>
        {footer && <div className="card-footer">{footer}</div>}
      </div>
    );
  }
);

Card.displayName = "Card";

export default Card;
