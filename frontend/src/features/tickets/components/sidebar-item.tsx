import { ReactNode } from "react";

interface SidebarItemProps {
  isActive?: boolean;
  onClick?: () => void;
  label: string;
  icon: ReactNode;
  alignRight?: boolean;
}

export function SidebarItem({
  isActive,
  onClick,
  label,
  icon,
  alignRight = false,
}: SidebarItemProps) {
  return (
    <button
      type="button"
      className={`sidebar-item ${isActive ? "is-active" : ""} ${alignRight ? "align-right" : ""}`}
      onClick={onClick}
    >
      {icon}
      <span className="sidebar-item-label">{label}</span>
    </button>
  );
}
