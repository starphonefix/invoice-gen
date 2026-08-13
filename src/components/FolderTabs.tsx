import type { ReactNode } from "react";

type TabItem = {
  id: string;
  label: string;
};

type FolderTabsProps = {
  tabs: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  children: ReactNode;
};

export function FolderTabs({ tabs, activeId, onChange, children }: FolderTabsProps) {
  return (
    <div className="folder-tabs">
      <div className="folder-tab-list" role="tablist">
        {tabs.map((tab) => {
          const isActive = tab.id === activeId;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`folder-tab ${isActive ? "is-active" : ""}`}
              onClick={() => onChange(tab.id)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      <div className="folder-tab-panel" role="tabpanel">
        {children}
      </div>
    </div>
  );
}
