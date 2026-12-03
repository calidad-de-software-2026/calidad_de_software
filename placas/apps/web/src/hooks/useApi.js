import { useCallback, useEffect, useState } from 'react'

/** Ejecuta una llamada a la API al montar y expone { data, error, loading, reload } */
export function useApi(request, deps = []) {
  const [state, setState] = useState({ data: null, error: '', loading: true })

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(request, deps)

  const reload = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: '' }))
    try {
      setState({ data: await load(), error: '', loading: false })
    } catch (err) {
      setState({ data: null, error: err.message, loading: false })
    }
  }, [load])

  useEffect(() => {
    reload()
  }, [reload])

  return { ...state, reload }
}
