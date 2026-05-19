import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { logbookApi } from '@/api/logbook'

export function useLogbookEntries(params) {
  return useQuery({
    queryKey: ['logbook', 'list', params],
    queryFn: () => logbookApi.list(params).then(r => r.data),
  })
}

export function useLogbookEntry(id) {
  return useQuery({
    queryKey: ['logbook', id],
    queryFn: () => logbookApi.get(id).then(r => r.data),
    enabled: Boolean(id),
  })
}

export function useCreateEntry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data) => logbookApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries(['logbook'])
      qc.invalidateQueries(['analytics'])
    },
  })
}

export function useUpdateEntry(id) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data) => logbookApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries(['logbook'])
      qc.invalidateQueries(['analytics'])
    },
  })
}

export function useDeleteEntry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id) => logbookApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries(['logbook'])
      qc.invalidateQueries(['analytics'])
    },
  })
}
