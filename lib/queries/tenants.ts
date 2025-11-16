/**
 * React Query hooks for tenant operations
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminSupabase } from '@/lib/supabaseClient'

// Query keys
export const tenantKeys = {
  all: ['tenants'] as const,
  lists: () => [...tenantKeys.all, 'list'] as const,
  list: (filters?: { status?: string }) => [...tenantKeys.lists(), filters] as const,
  details: () => [...tenantKeys.all, 'detail'] as const,
  detail: (id: string) => [...tenantKeys.details(), id] as const,
}

// Fetch all tenants
async function fetchTenants(filters?: { status?: string }) {
  let query = adminSupabase
    .from('core_tenants')
    .select('*')
    .eq('deleted_at', null)
    .order('created_at', { ascending: false })

  if (filters?.status) {
    query = query.eq('status', filters.status)
  }

  const { data, error } = await query
  if (error) throw error
  return data
}

// Fetch single tenant
async function fetchTenant(id: string) {
  const { data, error } = await adminSupabase
    .from('core_tenants')
    .select('*')
    .eq('tenant_id', id)
    .eq('deleted_at', null)
    .single()

  if (error) throw error
  return data
}

// Create tenant
async function createTenant(tenantData: any) {
  const { data, error } = await adminSupabase
    .from('core_tenants')
    .insert(tenantData)
    .select()
    .single()

  if (error) throw error
  return data
}

// Update tenant
async function updateTenant(id: string, updates: any) {
  const { data, error } = await adminSupabase
    .from('core_tenants')
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq('tenant_id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

// Delete tenant (soft delete)
async function deleteTenant(id: string) {
  const { data, error } = await adminSupabase
    .from('core_tenants')
    .update({
      deleted_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('tenant_id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

// React Query hooks
export function useTenants(filters?: { status?: string }) {
  return useQuery({
    queryKey: tenantKeys.list(filters),
    queryFn: () => fetchTenants(filters),
  })
}

export function useTenant(id: string) {
  return useQuery({
    queryKey: tenantKeys.detail(id),
    queryFn: () => fetchTenant(id),
    enabled: !!id,
  })
}

export function useCreateTenant() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createTenant,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: tenantKeys.lists() })
    },
  })
}

export function useUpdateTenant() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: any }) =>
      updateTenant(id, updates),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: tenantKeys.lists() })
      queryClient.invalidateQueries({ queryKey: tenantKeys.detail(data.tenant_id) })
    },
  })
}

export function useDeleteTenant() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteTenant,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: tenantKeys.lists() })
    },
  })
}

