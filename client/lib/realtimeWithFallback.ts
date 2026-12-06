import { supabase } from "./supabase";

const FALLBACK_POLL_INTERVAL_MS = 5000;

interface TableWatch {
  table: string;
  filter?: string;
}

export function subscribeWithPollingFallback(
  channelName: string,
  watches: TableWatch[],
  onChange: () => void
) {
  let isActive = true;
  let pollInterval: number | null = null;
  let hasFailed = false;

  const startPolling = () => {
    if (pollInterval !== null) return;
    pollInterval = window.setInterval(onChange, FALLBACK_POLL_INTERVAL_MS);
  };

  const stopPolling = () => {
    if (pollInterval === null) return;
    window.clearInterval(pollInterval);
    pollInterval = null;
  };

  let channel = supabase.channel(channelName);
  for (const watch of watches) {
    channel = channel.on(
      "postgres_changes",
      { event: "*", schema: "public", table: watch.table, filter: watch.filter },
      onChange
    );
  }

  channel.subscribe((status) => {
    if (!isActive) return;
    if (status === "SUBSCRIBED") {
      stopPolling();
      if (hasFailed) {
        hasFailed = false;
        onChange();
      }
      return;
    }
    if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
      hasFailed = true;
      startPolling();
    }
  });

  return () => {
    isActive = false;
    stopPolling();
    void supabase.removeChannel(channel);
  };
}
