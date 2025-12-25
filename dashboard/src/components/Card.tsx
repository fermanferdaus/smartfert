import type { ReactNode } from "react";

interface Props {
  title: string;
  value: string | number;
  icon: ReactNode;
}

export default function Card({ title, value, icon }: Props) {
  return (
    <div className="bg-white rounded-xl shadow p-4 flex items-center gap-4 h-25">
      {/* ICON */}
      <div className="flex items-center justify-center w-13 h-15 rounded-lg bg-red-50 text-red-600">
        {icon}
      </div>

      {/* TEXT */}
      <div>
        <span className="text-sm text-gray-500">{title}</span>
        <h2 className="text-2xl font-bold leading-tight">{value}</h2>
      </div>
    </div>
  );
}
