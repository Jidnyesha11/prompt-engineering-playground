import React, { useState } from "react";
import {
  useListPromptHistory,
  useDeletePromptSession,
  useTogglePromptFavorite,
  getListPromptHistoryQueryKey,
} from "@workspace/api-client-react";
import { format } from "date-fns";
import { Trash2, Star, Clock, FileText, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";

type FilterMode = "all" | "favorites";

export default function History() {
  const [filter, setFilter] = useState<FilterMode>("all");
  const { data: sessions = [], isLoading } = useListPromptHistory();
  const deleteSession = useDeletePromptSession();
  const toggleFavorite = useTogglePromptFavorite();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const displayed =
    filter === "favorites" ? sessions.filter((s) => s.isFavorite) : sessions;

  const handleDelete = async (id: number) => {
    await deleteSession.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListPromptHistoryQueryKey() });
  };

  const handleToggleFavorite = async (id: number, current: boolean) => {
    await toggleFavorite.mutateAsync({ id, data: { isFavorite: !current } });
    queryClient.invalidateQueries({ queryKey: getListPromptHistoryQueryKey() });
  };

  const favoriteCount = sessions.filter((s) => s.isFavorite).length;

  return (
    <div className="p-6 max-w-6xl mx-auto w-full flex-1 flex flex-col overflow-hidden">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Prompt History</h1>
          <p className="text-muted-foreground text-sm">
            Review and manage your previous prompts.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-muted/50 border border-border">
          <button
            onClick={() => setFilter("all")}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              filter === "all"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            All
            <span className="ml-1.5 text-[10px] text-muted-foreground">
              {sessions.length}
            </span>
          </button>
          <button
            onClick={() => setFilter("favorites")}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              filter === "favorites"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
            Favorites
            <span className="text-[10px] text-muted-foreground">
              {favoriteCount}
            </span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 pr-2">
        {isLoading ? (
          <div className="text-center text-muted-foreground py-10">
            Loading history...
          </div>
        ) : displayed.length === 0 ? (
          <div className="text-center text-muted-foreground py-16 border border-dashed rounded-lg">
            {filter === "favorites"
              ? "No favorites yet. Star a session to save it here."
              : "No prompt history found."}
          </div>
        ) : (
          displayed.map((session) => (
            <Card
              key={session.id}
              className="group overflow-hidden border-muted-foreground/20 hover:border-primary/40 transition-colors"
            >
              <CardContent className="p-0 flex flex-col sm:flex-row">
                <div className="flex-1 p-4 grid gap-3">
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {format(new Date(session.createdAt), "MMM d, h:mm a")}
                    </span>
                    <span className="flex items-center gap-1">
                      <FileText className="w-3 h-3" />
                      {session.tokenCount || 0} tokens
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-muted font-mono">
                      {session.model}
                    </span>
                    {session.isFavorite && (
                      <span className="flex items-center gap-1 text-amber-400">
                        <Star className="w-3 h-3 fill-amber-400" />
                        Starred
                      </span>
                    )}
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold mb-1 uppercase tracking-wider text-muted-foreground">
                      User Prompt
                    </h4>
                    <p className="text-sm font-mono line-clamp-2 text-foreground/80">
                      {session.userPrompt}
                    </p>
                  </div>
                  {session.systemPrompt && (
                    <div>
                      <h4 className="text-xs font-semibold mb-1 uppercase tracking-wider text-muted-foreground">
                        System Prompt
                      </h4>
                      <p className="text-xs font-mono line-clamp-1 text-muted-foreground">
                        {session.systemPrompt}
                      </p>
                    </div>
                  )}
                </div>

                <div className="bg-muted/30 p-4 sm:w-[38%] border-t sm:border-t-0 sm:border-l border-border flex flex-col justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-semibold mb-1 uppercase tracking-wider text-muted-foreground">
                      Response
                    </h4>
                    <p className="text-sm font-mono line-clamp-3 text-foreground/70">
                      {session.response}
                    </p>
                  </div>

                  <div className="flex items-center justify-between">
                    <button
                      onClick={() =>
                        handleToggleFavorite(session.id, session.isFavorite)
                      }
                      disabled={toggleFavorite.isPending}
                      title={
                        session.isFavorite
                          ? "Remove from favorites"
                          : "Add to favorites"
                      }
                      className={`flex items-center gap-1.5 text-xs px-2 py-1 rounded-md transition-all border ${
                        session.isFavorite
                          ? "border-amber-500/30 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20"
                          : "border-border bg-transparent text-muted-foreground hover:text-amber-400 hover:border-amber-500/30 hover:bg-amber-500/5 opacity-0 group-hover:opacity-100"
                      }`}
                    >
                      <Star
                        className={`w-3 h-3 transition-all ${
                          session.isFavorite
                            ? "fill-amber-400 text-amber-400"
                            : ""
                        }`}
                      />
                      {session.isFavorite ? "Starred" : "Star"}
                    </button>

                    <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:bg-destructive/10"
                        onClick={() => handleDelete(session.id)}
                        disabled={deleteSession.isPending}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => {
                          sessionStorage.setItem(
                            "loadSession",
                            JSON.stringify({
                              systemPrompt: session.systemPrompt,
                              userPrompt: session.userPrompt,
                            })
                          );
                          setLocation("/");
                        }}
                      >
                        Load <ChevronRight className="w-3 h-3 ml-1" />
                      </Button>
                    </div>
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
