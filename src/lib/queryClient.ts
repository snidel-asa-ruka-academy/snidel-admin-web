import { QueryClient } from "@tanstack/react-query";

export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: 1,
        staleTime: 30_000,
        refetchInterval: 180_000,
        refetchIntervalInBackground: false,
        refetchOnWindowFocus: false,
      },
    },
  });
}
