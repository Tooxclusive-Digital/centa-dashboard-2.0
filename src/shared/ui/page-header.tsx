"use client";

import React from "react";
import { createPortal } from "react-dom";

import InfoTooltip from "./info-tooltip";
import { useInTabbedPage, useTabActions } from "./tabbed-page";

interface PageHeaderProps {
  title: string;
  description?: string;
  children?: React.ReactNode;
  icon?: React.ReactNode;
  tooltip?: string;
  /**
   * A header inside the page (a column, a panel) rather than the page's own:
   * it keeps its title and its buttons where it is, even in a tabbed page.
   */
  section?: boolean;
}

/**
 * Page title (display font), optional description, and actions on the right.
 * Inside a tabbed page the frame shows the title and the tabs, so this keeps
 * only the description, and its actions go to the end of the tab row (the
 * title stays for screen readers).
 */
const PageHeader = ({
  title,
  description,
  children,
  icon,
  tooltip,
  section = false,
}: PageHeaderProps) => {
  const inTabs = useInTabbedPage() && !section;
  const tabActions = useTabActions();
  if (inTabs) {
    const actions = children && tabActions ? createPortal(children, tabActions) : null;
    if (!description) {
      return (
        <>
          <h2 className="sr-only">{title}</h2>
          {actions}
        </>
      );
    }
    return (
      <div className="min-w-0">
        <h2 className="sr-only">{title}</h2>
        <p className="max-w-3xl text-sm leading-relaxed text-ink-2">{description}</p>
        {actions}
      </div>
    );
  }
  const Heading = section ? "h2" : "h1";
  return (
    // Actions sit level with the middle of the title block, not its bottom.
    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div className="min-w-0">
        <div className="flex items-center gap-3">
          {icon && <div className="flex items-center text-primary">{icon}</div>}
          <Heading className="font-display text-[20px] font-semibold leading-tight tracking-[-0.02em] text-ink first-letter:uppercase sm:text-[22px]">
            {title}
          </Heading>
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
