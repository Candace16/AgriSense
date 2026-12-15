import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2, // 2 minutes
      retry: false, // Don't spam failing backend in real mode
      refetchOnWindowFocus: false,
    },
  },
});
