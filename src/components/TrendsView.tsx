"use client";

import { useState, useEffect } from "react";
import { TrendsDashboard } from "@/components/TrendsDashboard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

export function TrendsView() {
  const [topic, setTopic] = useState("AI, Quantum Computing, Gene Editing");
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFetchData = () => {
    setIsLoading(true);
    setError(null);
    fetch("/api/trends")
      .then((res) => {
        if (!res.ok) {
          throw new Error("Network response was not ok");
        }
        return res.json();
      })
      .then((data) => {
        setData(data);
      })
      .catch((err) => {
        setError("Failed to fetch trend data. Please try again later.");
        console.error(err);
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  // Fetch data on initial load
  useEffect(() => {
    handleFetchData();
  }, []);

  return (
    <div className="container mx-auto p-4 md:p-8">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold mb-2">Trend Analysis & Forecasting</h1>
        <p className="text-muted-foreground">
          Analyze publication trends, top authors, and more across the global patent database.
        </p>
      </div>

      <div className="flex w-full max-w-2xl mx-auto items-center space-x-2 mb-8">
        <Input
          type="text"
          placeholder="e.g., CRISPR, Quantum Computing, etc."
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleFetchData()}
          className="bg-black border-bloomberg-amber focus:ring-bloomberg-amber"
        />
        <Button onClick={handleFetchData} disabled={isLoading} className="bg-bloomberg-amber text-black hover:bg-opacity-80">
          {isLoading ? <Spinner size="small" /> : "Analyze"}
        </Button>
      </div>

      {error && <p className="text-red-500 text-center">{error}</p>}

      {isLoading && !data && (
         <div className="flex items-center justify-center h-96">
            <Spinner size="large" />
        </div>
      )}
      
      {data && <TrendsDashboard data={data} />}

    </div>
  );
}