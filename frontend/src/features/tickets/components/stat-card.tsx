import { ReactNode } from "react";

interface StatCardProps {
  icon: ReactNode;
  label: string;
  value: string;
  tone: "blue" | "green" | "red";
}

export function StatCard({ icon, label, value, tone }: StatCardProps) {
  return (
    <article className={`stat-card stat-${tone}`}>
      {icon}
      <p className="stat-label">{label}</p>
      <p className="stat-value">{value}</p>
    </article>
  );
}
