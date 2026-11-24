import { useCallback, useEffect, useRef, useState } from 'react'

import { isAbortError, toApiError, type ApiError } from './api'

export type QueryState<T> = {
  data: T | null
  loading: boolean
  error: ApiError | null
}

/** Runs a read request on mount and whenever `key` changes. */
export function useApiQuery<T>(
  key: string,
  fetcher: (signal: AbortSignal) => Promise<T>,
  enabled = true,
): QueryState<T> & { reload: () => void } {
  const [state, setState] = useState<QueryState<T>>({
    data: null,
    loading: enabled,
    error: null,
  })
  const [reloadIndex, setReloadIndex] = useState(0)
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher

  useEffect(() => {
    if (!enabled) {
      setState({ data: null, loading: false, error: null })
      return
    }

    const controller = new AbortController()
    setState({ data: null, loading: true, error: null })

    fetcherRef
      .current(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setState({ data, loading: false, error: null })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || isAbortError(error)) return
        setState({ data: null, loading: false, error: toApiError(error) })
      })

    return () => controller.abort()
  }, [enabled, key, reloadIndex])

  const reload = useCallback(() => setReloadIndex((value) => value + 1), [])

  return { ...state, reload }
}

export type MutationResult<T> = {
  ok: boolean
  data: T | null
  error: ApiError | null
}

export type MutationState<T> = {
  data: T | null
  loading: boolean
  error: ApiError | null
  success: boolean
}

/** Runs a write request with managed loading, success, and error state. */
export function useApiMutation<TArgs extends unknown[], TData>(
  mutation: (...args: TArgs) => Promise<TData>,
): MutationState<TData> & {
  run: (...args: TArgs) => Promise<MutationResult<TData>>
  reset: () => void
} {
  const mutationRef = useRef(mutation)
  mutationRef.current = mutation
  const [state, setState] = useState<MutationState<TData>>({
    data: null,
    loading: false,
    error: null,
    success: false,
  })

  const run = useCallback(async (...args: TArgs): Promise<MutationResult<TData>> => {
    setState({ data: null, loading: true, error: null, success: false })

    try {
      const data = await mutationRef.current(...args)
      setState({ data, loading: false, error: null, success: true })
      return { ok: true, data, error: null }
    } catch (error) {
      if (isAbortError(error)) {
        return { ok: false, data: null, error: null }
      }

      const apiError = toApiError(error)
      setState({ data: null, loading: false, error: apiError, success: false })
      return { ok: false, data: null, error: apiError }
    }
  }, [])

  const reset = useCallback(() => {
    setState({ data: null, loading: false, error: null, success: false })
  }, [])

  return { ...state, run, reset }
}
