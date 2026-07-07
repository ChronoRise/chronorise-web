"use client";

/**
 * useApi — generic data-fetching hook.
 *
 * Usage:
 *   const { data, isLoading, error, refetch } = useApi(() => playerApi.me());
 *   // deps array re-triggers fetch when values change
 *   const { data } = useApi(() => tournamentsApi.list(), [session]);
 */

import { useEffect, useState, useCallback, useRef } from "react";
import { ApiError } from "@/lib/api";

interface UseApiReturn<T> {
  data: T | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
  /** Manually set data (useful for optimistic updates) */
  setData: React.Dispatch<React.SetStateAction<T | null>>;
}

export function useApi<T>(
  fetcher: () => Promise<T>,
  deps: unknown[] = []
): UseApiReturn<T> {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const run = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await fetcherRef.current();
      setData(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    run();
  }, [run]);

  return { data, isLoading, error, refetch: run, setData };
}

/**
 * useApiMutation — for write operations (POST / PUT / DELETE).
 *
 * Usage:
 *   const { mutate, isLoading, error } = useApiMutation(
 *     (id: string) => tournamentsApi.enter(id),
 *     { onSuccess: (data) => toast.success("Entered!") }
 *   );
 *   <button onClick={() => mutate(tournament.id)} />
 */

interface UseApiMutationOptions<TData, TVariables> {
  onSuccess?: (data: TData, variables: TVariables) => void;
  onError?: (error: string, variables: TVariables) => void;
}

interface UseApiMutationReturn<TData, TVariables> {
  mutate: (variables: TVariables) => Promise<TData | null>;
  isLoading: boolean;
  error: string | null;
  data: TData | null;
  reset: () => void;
}

export function useApiMutation<TData, TVariables = void>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  options?: UseApiMutationOptions<TData, TVariables>
): UseApiMutationReturn<TData, TVariables> {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<TData | null>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const mutate = useCallback(async (variables: TVariables): Promise<TData | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await mutationFn(variables);
      setData(result);
      optionsRef.current?.onSuccess?.(result, variables);
      return result;
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "An unexpected error occurred.";
      setError(msg);
      optionsRef.current?.onError?.(msg, variables);
      return null;
    } finally {
      setIsLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reset = useCallback(() => {
    setIsLoading(false);
    setError(null);
    setData(null);
  }, []);

  return { mutate, isLoading, error, data, reset };
}
