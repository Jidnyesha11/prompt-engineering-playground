import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { PROMPT_TEMPLATES, CATEGORIES, type PromptTemplate, type TemplateCategory } from "@/data/templates";

interface TemplatesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (template: PromptTemplate) => void;
}

const CATEGORY_COLORS: Record<TemplateCategory, string> = {
  Marketing: "bg-rose-500/15 text-rose-400 border-rose-500/20",
  Coding: "bg-violet-500/15 text-violet-400 border-violet-500/20",
  Research: "bg-sky-500/15 text-sky-400 border-sky-500/20",
  Education: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
  Business: "bg-amber-500/15 text-amber-400 border-amber-500/20",
};

export function TemplatesModal({ open, onOpenChange, onSelect }: TemplatesModalProps) {
  const [activeCategory, setActiveCategory] = useState<TemplateCategory | "All">("All");
  const [preview, setPreview] = useState<PromptTemplate | null>(null);

  const filtered =
    activeCategory === "All"
      ? PROMPT_TEMPLATES
      : PROMPT_TEMPLATES.filter((t) => t.category === activeCategory);

  function handleUse(template: PromptTemplate) {
    onSelect(template);
    onOpenChange(false);
    setPreview(null);
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) setPreview(null); }}>
      <DialogContent className="max-w-4xl h-[600px] flex flex-col p-0 gap-0">
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border shrink-0">
          <DialogTitle className="text-base font-semibold tracking-tight">
            Prompt Templates
          </DialogTitle>
          <p className="text-xs text-muted-foreground mt-0.5">
            Select a template to load it into the system prompt.
          </p>
        </DialogHeader>

        <div className="flex flex-1 min-h-0">
          {/* Sidebar */}
          <div className="w-36 shrink-0 border-r border-border flex flex-col py-3 px-2 gap-0.5">
            <button
              onClick={() => setActiveCategory("All")}
              className={`text-left text-xs px-3 py-2 rounded-md font-medium transition-colors ${
                activeCategory === "All"
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              }`}
              data-testid="category-all"
            >
              All
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`text-left text-xs px-3 py-2 rounded-md font-medium transition-colors ${
                  activeCategory === cat
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                }`}
                data-testid={`category-${cat.toLowerCase()}`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Template list */}
          <div className="flex flex-1 min-w-0 min-h-0">
            <ScrollArea className="flex-1">
              <div className="p-3 grid grid-cols-1 gap-2">
                {filtered.map((template) => (
                  <button
                    key={template.id}
                    onClick={() => setPreview(template)}
                    data-testid={`template-${template.id}`}
                    className={`w-full text-left rounded-lg border p-3 transition-all ${
                      preview?.id === template.id
                        ? "border-primary/50 bg-primary/5"
                        : "border-border bg-muted/20 hover:border-border/80 hover:bg-muted/40"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-medium text-foreground leading-snug">
                        {template.name}
                      </span>
                      <span
                        className={`shrink-0 text-[10px] font-medium px-1.5 py-0.5 rounded border ${CATEGORY_COLORS[template.category]}`}
                      >
                        {template.category}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                      {template.description}
                    </p>
                  </button>
                ))}
              </div>
            </ScrollArea>

            {/* Preview pane */}
            {preview && (
              <div className="w-72 shrink-0 border-l border-border flex flex-col min-h-0">
                <div className="px-4 py-3 border-b border-border shrink-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-semibold text-foreground">{preview.name}</span>
                    <span
                      className={`text-[10px] font-medium px-1.5 py-0.5 rounded border ${CATEGORY_COLORS[preview.category]}`}
                    >
                      {preview.category}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">{preview.description}</p>
                </div>

                <ScrollArea className="flex-1 px-4 py-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                    System Prompt
                  </p>
                  <p className="text-xs text-foreground/80 leading-relaxed font-mono whitespace-pre-wrap">
                    {preview.systemPrompt}
                  </p>

                  {preview.exampleUserPrompt && (
                    <>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mt-4 mb-2">
                        Example User Prompt
                      </p>
                      <p className="text-xs text-muted-foreground leading-relaxed italic">
                        {preview.exampleUserPrompt}
                      </p>
                    </>
                  )}
                </ScrollArea>

                <div className="px-4 py-3 border-t border-border shrink-0">
                  <Button
                    size="sm"
                    className="w-full"
                    onClick={() => handleUse(preview)}
                    data-testid="use-template-button"
                  >
                    Use Template
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
