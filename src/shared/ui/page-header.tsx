import React from "react";
import InfoTooltip from "./info-tooltip";

interface PageHeaderProps {
  title: string;
  description?: string;
  children?: React.ReactNode;
  icon?: React.ReactNode;
  tooltip?: string;
}

/** Page title (display font), optional description, and actions on the right. */
const PageHeader = ({
  title,
  description,
  children,
  icon,
  tooltip,
}: PageHeaderProps) => {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        <div className="flex items-center gap-3">
          {icon && <div className="flex items-center text-primary">{icon}</div>}
          <h1 className="font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink first-letter:uppercase sm:text-[30px]">
            {title}
          </h1>
          {tooltip && <InfoTooltip content={tooltip} />}
        </div>

        {description && (
          <p className="mt-1.5 max-w-3xl text-[15px] leading-relaxed text-ink-2">
            {description}
          </p>
        )}
      </div>
      {children ? (
        <div className="flex flex-wrap items-center gap-2.5">{children}</div>
      ) : null}
    </div>
  );
};

export default PageHeader;
