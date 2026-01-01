import { NextResponse } from "next/server";

export async function GET() {
  // In a real application, you would fetch and process data from a database
  // based on query parameters. For now, we return static mock data.
  const mockData = {
    keywordTrends: {
      data: [
        { year: "2018", "AI/ML": 2800, "Quantum Computing": 1200, "Gene Editing": 1900 },
        { year: "2019", "AI/ML": 3500, "Quantum Computing": 1800, "Gene Editing": 2200 },
        { year: "2020", "AI/ML": 4500, "Quantum Computing": 2400, "Gene Editing": 2700 },
        { year: "2021", "AI/ML": 6000, "Quantum Computing": 3100, "Gene Editing": 4100 },
        { year: "2022", "AI/ML": 8200, "Quantum Computing": 4200, "Gene Editing": 5800 },
        { year: "2023", "AI/ML": 11000, "Quantum Computing": 5500, "Gene Editing": 7500 },
        { year: "2024", "AI/ML": 14500, "Quantum Computing": 8100, "Gene Editing": 9200 },
      ],
      config: {
        "AI/ML": {
          label: "AI/ML",
          color: "hsl(var(--chart-1))",
        },
        "Quantum Computing": {
          label: "Quantum Computing",
          color: "hsl(var(--chart-2))",
        },
        "Gene Editing": {
          label: "Gene Editing",
          color: "hsl(var(--chart-3))",
        },
      },
    },
    topAuthors: {
      data: [
        { name: "Dr. Evelyn Reed", value: 98, fill: "var(--color-name)" },
        { name: "Dr. Kenji Tanaka", value: 76, fill: "var(--color-name)" },
        { name: "Dr. Anya Sharma", value: 71, fill: "var(--color-name)" },
        { name: "Dr. Marcus Chen", value: 65, fill: "var(--color-name)" },
        { name: "Dr. Sofia Rossi", value: 58, fill: "var(--color-name)" },
        { name: "Dr. Leo Martinez", value: 52, fill: "var(--color-name)" },
      ],
      config: {
        value: {
          label: "Publications",
          color: "hsl(var(--chart-1))",
        },
      },
    },
    topInstitutions: {
      data: [
        { name: "Innovatech University", value: 543, fill: "var(--color-name)" },
        { name: "QuantumLeap Institute", value: 487, fill: "var(--color-name)" },
        { name: "BioGen Labs", value: 421, fill: "var(--color-name)" },
        { name: "Global Research Org", value: 376, fill: "var(--color-name)" },
        { name: "Future Studies Center", value: 312, fill: "var(--color-name)" },
      ],
      config: {
        value: {
          label: "Publications",
          color: "hsl(var(--chart-2))",
        },
      },
    },
    collaborationHotspots: {
        data: [
            { name: "USA", value: 1250, fill: "var(--color-name)" },
            { name: "China", value: 980, fill: "var(--color-name)" },
            { name: "Germany", value: 750, fill: "var(--color-name)" },
            { name: "UK", value: 680, fill: "var(--color-name)" },
            { name: "Japan", value: 550, fill: "var(--color-name)" },
        ],
        config: {
            value: {
                label: "Collaborations",
                color: "hsl(var(--chart-3))",
            },
        }
    }
  };

  return NextResponse.json(mockData);
}