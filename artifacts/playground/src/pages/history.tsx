import React from "react";
import { useListPromptHistory, useDeletePromptSession } from "@workspace/api-client-react";
import { format } from "date-fns";
import { Trash2, Star, Clock, FileText, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQueryClient } from "@tanstack/react-query";
import { getListPromptHistoryQueryKey } from "@workspace/api-client-react";

export default function History() {
  const { data: sessions = [], isLoading } = useListPromptHistory();
  const deleteSession = useDeletePromptSession();
  const queryClient = useQueryClient();

  const handleDelete = async (id: number) => {
    await deleteSession.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListPromptHistoryQueryKey() });
  };

  return (
    <div className="p-6 max-w-6xl mx-auto w-full flex-1 flex flex-col overflow-hidden">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Prompt History</h1>
          <p className="text-muted-foreground text-sm">Review and manage your previous prompts.</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4 pr-2">
        {isLoading ? (
          <div className="text-center text-muted-foreground py-10">Loading history...</div>
        ) : sessions.length === 0 ? (
          <div className="text-center text-muted-foreground py-10 border border-dashed rounded-lg">No prompt history found.</div>
        ) : (
          sessions.map((session) => (
            <Card key={session.id} className="group overflow-hidden border-muted-foreground/20 hover:border-primary/50 transition-colors">
              <CardContent className="p-0 flex flex-col sm:flex-row">
                <div className="flex-1 p-4 grid gap-3">
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {format(new Date(session.createdAt), "MMM d, h:mm a")}</span>
                    <span className="flex items-center gap-1"><FileText className="w-3 h-3" /> {session.tokenCount || 0} tokens</span>
                    <span className="px-1.5 py-0.5 rounded bg-muted font-mono">{session.model}</span>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold mb-1 text-foreground/80">User Prompt</h4>
                    <p className="text-sm font-mono line-clamp-2 text-muted-foreground">{session.userPrompt}</p>
                  </div>
                </div>
                <div className="bg-muted/30 p-4 sm:w-[40%] border-t sm:border-t-0 sm:border-l border-border flex flex-col justify-between">
                  <div>
                    <h4 className="text-xs font-semibold mb-1 uppercase tracking-wider text-muted-foreground">Response Preview</h4>
                    <p className="text-sm font-mono line-clamp-2">{session.response}</p>
                  </div>
                  <div className="flex justify-end gap-2 mt-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => handleDelete(session.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                    <Button variant="secondary" size="sm" className="h-8">
                      Load <ChevronRight className="w-3 h-3 ml-1" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
