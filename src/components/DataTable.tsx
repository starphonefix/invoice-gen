import type { ReactNode } from "react";

export const DATA_TABLE_CLASS = "data-table";
export const DATA_TABLE_TH = "data-table-th";
export const DATA_TABLE_TD = "data-table-td";

type DataTableSectionProps = {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
};

export function DataTableSection({
  title,
  description,
  actions,
  children,
  footer,
}: DataTableSectionProps) {
  return (
    <section className="data-table-section">
      <div className="section-header">
        <div>
          <h1>{title}</h1>
          {description ? <p className="section-desc">{description}</p> : null}
        </div>
        {actions ? <div className="section-actions">{actions}</div> : null}
      </div>
      <div className="data-table-frame">{children}</div>
      {footer ? <div className="data-table-footer">{footer}</div> : null}
    </section>
  );
}

type DataTableFrameProps = {
  children: ReactNode;
};

export function DataTableFrame({ children }: DataTableFrameProps) {
  return <div className="data-table-scroll">{children}</div>;
}
