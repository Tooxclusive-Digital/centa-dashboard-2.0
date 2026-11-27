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
    // Actions sit level with the middle of the title block, not its bottom.
    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div className="min-w-0">
        <div className="flex items-center gap-3">
          {icon && <div className="flex items-center text-primary">{icon}</div>}
          <h1 className="font-display text-[20px] font-semibold leading-tight tracking-[-0.02em] text-ink first-letter:uppercase sm:text-[22px]">
            {title}
          </h1>
          {tooltip && <InfoTooltip content={tooltip} />}
        </div>

        {description && (
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-ink-2">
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
