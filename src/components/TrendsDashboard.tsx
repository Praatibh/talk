"use client"

import { KeywordTrendChart } from "@/components/trends/KeywordTrendChart";
import { TopItemsChart } from "@/components/trends/TopItemsChart";

interface TrendsDashboardProps {
    data: any;
}

export function TrendsDashboard({ data }: TrendsDashboardProps) {
    if (!data) {
        return (
            <div className="flex items-center justify-center h-64">
                <p className="text-muted-foreground">Enter a topic to see trend analysis.</p>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="lg:col-span-2">
                <KeywordTrendChart
                    data={data.keywordTrends.data}
                    config={data.keywordTrends.config}
                    title="Keyword Publication Trends"
                />
            </div>
            <TopItemsChart
                data={data.topAuthors.data}
                config={data.topAuthors.config}
                title="Top Authors by Publication Volume"
                dataKey="value"
            />
            <TopItemsChart
                data={data.topInstitutions.data}
                config={data.topInstitutions.config}
                title="Top Institutions by Publication Volume"
                dataKey="value"
            />
             <div className="lg:col-span-2">
                <TopItemsChart
                    data={data.collaborationHotspots.data}
                    config={data.collaborationHotspots.config}
                    title="Collaboration Hotspots by Country"
                    dataKey="value"
                />
            </div>
        </div>
    );
}