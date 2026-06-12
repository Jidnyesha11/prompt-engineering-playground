import React from "react";

export default function Compare() {
  return (
    <div className="p-6 max-w-6xl mx-auto w-full flex-1 flex flex-col items-center justify-center text-center">
      <h1 className="text-2xl font-bold tracking-tight mb-2">Compare Prompts</h1>
      <p className="text-muted-foreground text-sm max-w-md">
        Run two system prompts side-by-side to evaluate model behavior and response quality.
      </p>
      <div className="mt-8 p-8 border border-dashed rounded-lg bg-muted/10 w-full">
        <p className="text-muted-foreground">Compare functionality coming soon.</p>
      </div>
    </div>
  );
}
