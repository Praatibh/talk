"use client"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"

interface TopItemsChartProps {
  data: any[]
  config: ChartConfig
  title: string
  dataKey: string
}

export function TopItemsChart({ data, config, title, dataKey }: TopItemsChartProps) {
  return (
    <div className="border rounded-lg p-4">
      <h3 className="text-lg font-semibold mb-4">{title}</h3>
      <ChartContainer config={config} className="h-[250px] w-full">
        <BarChart
          accessibilityLayer
          data={data}
          layout="vertical"
          margin={{ left: 10, right: 10 }}
        >
          <CartesianGrid horizontal={false} />
          <YAxis
            dataKey="name"
            type="category"
            tickLine={false}
            tickMargin={10}
            axisLine={false}
            className="text-sm"
            width={120} // Adjust width to prevent label cropping
          />
          <XAxis dataKey={dataKey} type="number" hide />
          <ChartTooltip
            cursor={false}
            content={<ChartTooltipContent hideLabel />}
          />
          <Bar dataKey={dataKey} fill="var(--color-count)" radius={5} />
        </BarChart>
      </ChartContainer>
    </div>
  )
}