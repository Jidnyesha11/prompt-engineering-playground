import React, { useState, useRef, useEffect } from "react";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Play, Copy, X, Loader2, LayoutTemplate } from "lucide-react";
import { useCreateGeminiConversation, useSavePromptSession } from "@workspace/api-client-react";
import { TemplatesModal } from "@/components/templates-modal";
import type { PromptTemplate } from "@/data/templates";

export default function Playground() {
  const [systemPrompt, setSystemPrompt] = useState("");
  const [userPrompt, setUserPrompt] = useState("");
  const [response, setResponse] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [stats, setStats] = useState({ time: 0, tokens: 0 });
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const { toast } = useToast();

  function handleTemplateSelect(template: PromptTemplate) {
    setSystemPrompt(template.systemPrompt);
    if (template.exampleUserPrompt) {
      setUserPrompt(template.exampleUserPrompt);
    }
    toast({ description: `Loaded: ${template.name}` });
  }

  const createConversation = useCreateGeminiConversation();
  const saveSession = useSavePromptSession();

  const handleRun = async () => {
    if (!userPrompt.trim()) {
      toast({ title: "Error", description: "User prompt cannot be empty.", variant: "destructive" });
      return;
    }

    setIsGenerating(true);
    setResponse("");
    const startTime = Date.now();

    try {
      // 1. Create conversation
      const conv = await createConversation.mutateAsync({
        data: {
          title: "Playground Session",
          systemPrompt: systemPrompt || undefined,
        }
      });

      // 2. Stream message response using raw fetch
      const res = await fetch(`${import.meta.env.BASE_URL}api/gemini/conversations/${conv.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: userPrompt, systemPrompt }),
      });

      if (!res.ok) throw new Error("Stream failed");

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let fullResponse = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(5));
                if (data.type === 'chunk' && data.content) {
                  fullResponse += data.content;
                  setResponse(fullResponse);
                }
              } catch (e) {
                // ignore parsing error for incomplete chunks
              }
            }
          }
        }
      }

      const executionTime = Date.now() - startTime;
      const estimatedTokens = Math.round((systemPrompt.length + userPrompt.length + fullResponse.length) / 4);
      setStats({ time: executionTime, tokens: estimatedTokens });

      // 3. Save to history
      saveSession.mutate({
        data: {
          systemPrompt,
          userPrompt,
          response: fullResponse,
          model: "gemini-2.5-flash",
          executionTimeMs: executionTime,
          tokenCount: estimatedTokens,
          isFavorite: false
        }
      });

    } catch (err) {
      toast({ title: "Generation failed", description: String(err), variant: "destructive" });
    } finally {
      setIsGenerating(false);
    }
  };

  // Load a session from history if one was stored
  useEffect(() => {
    const raw = sessionStorage.getItem("loadSession");
    if (raw) {
      try {
        const { systemPrompt: sp, userPrompt: up } = JSON.parse(raw);
        if (sp !== undefined) setSystemPrompt(sp);
        if (up !== undefined) setUserPrompt(up);
      } catch {
        // ignore
      }
      sessionStorage.removeItem("loadSession");
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        handleRun();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [userPrompt, systemPrompt]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <TemplatesModal
        open={templatesOpen}
        onOpenChange={setTemplatesOpen}
        onSelect={handleTemplateSelect}
      />

      <div className="h-12 border-b border-border bg-muted/30 px-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium px-2 py-1 rounded bg-primary/10 text-primary">gemini-2.5-flash</span>
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs gap-1.5"
            onClick={() => setTemplatesOpen(true)}
          >
            <LayoutTemplate className="w-3.5 h-3.5" />
            Templates
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground hidden sm:inline-flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-muted font-mono text-[10px]">Ctrl</kbd>+
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-muted font-mono text-[10px]">Enter</kbd> to run
          </span>
          <Button size="sm" onClick={handleRun} disabled={isGenerating}>
            {isGenerating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Play className="w-4 h-4 mr-2" />}
            {isGenerating ? "Generating..." : "Run"}
          </Button>
        </div>
      </div>

      <ResizablePanelGroup direction="horizontal" className="flex-1">
        <ResizablePanel defaultSize={50} minSize={30} className="flex flex-col border-r border-border">
          <div className="flex-1 flex flex-col p-4 gap-4 overflow-y-auto">
            <div className="flex flex-col gap-2 flex-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">System Prompt</label>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setSystemPrompt("")}><X className="w-3 h-3" /></Button>
              </div>
              <Textarea
                className="flex-1 resize-none font-mono text-sm"
                placeholder="You are a helpful assistant..."
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2 flex-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">User Prompt</label>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setUserPrompt("")}><X className="w-3 h-3" /></Button>
              </div>
              <Textarea
                className="flex-1 resize-none font-mono text-sm focus-visible:ring-primary"
                placeholder="Write your prompt here..."
                value={userPrompt}
                onChange={(e) => setUserPrompt(e.target.value)}
              />
            </div>
          </div>
        </ResizablePanel>
        
        <ResizableHandle withHandle />
        
        <ResizablePanel defaultSize={50} minSize={30} className="flex flex-col bg-muted/10">
          <div className="p-4 border-b border-border flex items-center justify-between h-[45px]">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Response</label>
            {response && (
              <div className="flex items-center gap-4">
                <div className="flex gap-3 text-xs text-muted-foreground font-mono">
                  <span>{(stats.time / 1000).toFixed(2)}s</span>
                  <span>~{stats.tokens} tokens</span>
                </div>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => {
                  navigator.clipboard.writeText(response);
                  toast({ description: "Copied to clipboard" });
                }}><Copy className="w-3 h-3" /></Button>
              </div>
            )}
          </div>
          <div className="flex-1 p-4 overflow-y-auto font-mono text-sm leading-relaxed whitespace-pre-wrap">
            {response || (isGenerating ? (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" /> Thinking...
              </div>
            ) : (
              <span className="text-muted-foreground/50">Run a prompt to see the output.</span>
            ))}
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}
