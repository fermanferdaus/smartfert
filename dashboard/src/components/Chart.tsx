import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface Props {
  data: {
    jam: string;
    berat: number;
  }[];
}

export default function Chart({ data }: Props) {
  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />

          {/* X AXIS (JAM) */}
          <XAxis dataKey="jam" tick={{ fontSize: 12 }} />

          {/* Y AXIS (BERAT + KG) */}
          <YAxis
            tickFormatter={(value) => `${value} Kg`}
            tick={{ fontSize: 12 }}
          />

          {/* TOOLTIP */}
          <Tooltip
            formatter={(value) => `${value} Kg`}
            labelFormatter={(label) => `Jam ${label}`}
          />

          <Line
            type="monotone"
            dataKey="berat"
            stroke="#dc2626"
            strokeWidth={3}
            dot={{ r: 4 }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
