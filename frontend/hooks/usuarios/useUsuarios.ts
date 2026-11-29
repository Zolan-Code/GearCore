import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { fetchWithAuth } from '../../lib/api';

export type Rol = 'ADMINISTRADOR' | 'RECEPCIONISTA' | 'MECANICO';

export function getNombreRol(rol: Rol | string | null | undefined): string {
  if (rol === 'ADMINISTRADOR') return 'Administrador';
  if (rol === 'RECEPCIONISTA') return 'Asesor de servicios';
  if (rol === 'MECANICO') return 'Mecánico';
  return rol || 'Sin rol';
}


export interface Usuario {
  id: string;
  nombre: string;
  email: string;
  rol: Rol;
  activo: boolean;
  creadoEn: string;
  _count?: {
    ordenesAsignadas: number;
  };
}

export interface RegistroAuditoria {
  id: string;
  usuarioId: string | null;
  accion: string;
  entidad: string;
  entidadId: string | null;
  detalles: string | null;
  creadoEn: string;
  usuario: {
    id: string;
    nombre: string;
    email: string;
    rol: Rol;
  } | null;
}

export interface CrearUsuarioDto {
  nombre: string;
  email: string;
  password: string;
  rol: Rol;
}

// Hook para consultar lista de usuarios del sistema
export function useUsuarios(params?: { sortBy?: string; sortOrder?: 'asc' | 'desc' }) {
  return useQuery({
    queryKey: ['usuarios', params?.sortBy, params?.sortOrder],
    queryFn: async () => {
      const q = new URLSearchParams();
      if (params?.sortBy) q.set('sortBy', params.sortBy);
      if (params?.sortOrder) q.set('sortOrder', params.sortOrder);
      const url = q.toString() ? `/usuarios?${q}` : '/usuarios';
      const data = await fetchWithAuth<Usuario[]>(url);
      return data || [];
    },
    placeholderData: keepPreviousData,
  });
}

// Hook para consultar bitácora de auditoría
export function useAuditoria(params?: { sortBy?: string; sortOrder?: 'asc' | 'desc'; limite?: number }) {
  return useQuery({
    queryKey: ['auditoria', params?.sortBy, params?.sortOrder, params?.limite],
    queryFn: async () => {
      const q = new URLSearchParams();
      if (params?.sortBy) q.set('sortBy', params.sortBy);
      if (params?.sortOrder) q.set('sortOrder', params.sortOrder);
      if (params?.limite) q.set('limite', String(params.limite));
      const url = q.toString() ? `/auditoria?${q}` : '/auditoria';
      const data = await fetchWithAuth<RegistroAuditoria[]>(url);
      return data || [];
    },
    placeholderData: keepPreviousData,
  });
}

// Hook para consultar el perfil del usuario actualmente autenticado (usado por el layout y sidebar)
export function useMiPerfil(enabled = true) {
  return useQuery({
    queryKey: ['perfil'],
    queryFn: async () => {
      const data = await fetchWithAuth<Usuario>('/perfil');
      return data;
    },
    enabled,
    staleTime: 60000,
  });
}

// Mutación: Actualizar Nombre de Perfil Propio
export function useActualizarMiPerfil() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ nombre }: { nombre: string }) => {
      return fetchWithAuth<Usuario>('/perfil', {
        method: 'PATCH',
        body: JSON.stringify({ nombre }),
      });
    },
    onSuccess: (perfilActualizado) => {
      queryClient.setQueryData(['perfil'], perfilActualizado);
      queryClient.invalidateQueries({ queryKey: ['perfil'] });
      queryClient.invalidateQueries({ queryKey: ['usuarios'] });
    },
  });
}

// Mutación: Crear Usuario
export function useCrearUsuario() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (dto: CrearUsuarioDto) => {
      return fetchWithAuth<Usuario>('/usuarios', {
        method: 'POST',
        body: JSON.stringify(dto),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usuarios'] });
      queryClient.invalidateQueries({ queryKey: ['auditoria'] });
    },
  });
}

// Mutación: Cambiar Rol
export function useCambiarRolUsuario() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ usuarioId, rol }: { usuarioId: string; rol: Rol }) => {
      return fetchWithAuth<Usuario>(`/usuarios/${usuarioId}/rol`, {
        method: 'PATCH',
        body: JSON.stringify({ rol }),
      });
    },
    onSuccess: async (actualizado, variables) => {
      // 1. Invalidar lista general de usuarios y registros de auditoría
      queryClient.invalidateQueries({ queryKey: ['usuarios'] });
      queryClient.invalidateQueries({ queryKey: ['auditoria'] });

      // 2. Si el usuario modificado es el propio, refrescar el perfil para que el sidebar se actualice
      if (queryClient.getQueryData<Usuario>(['perfil'])?.id === variables.usuarioId) {
        await queryClient.invalidateQueries({ queryKey: ['perfil'] });
      }
    },
  });
}

// Mutación: Activar / Desactivar Usuario
export function useToggleEstadoUsuario() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ usuarioId, activo }: { usuarioId: string; activo: boolean }) => {
      return fetchWithAuth<Usuario>(`/usuarios/${usuarioId}/estado`, {
        method: 'PATCH',
        body: JSON.stringify({ activo }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usuarios'] });
      queryClient.invalidateQueries({ queryKey: ['auditoria'] });
    },
  });
}

// Mutación: Restablecer contraseña de otro usuario (solo Administrador)
export function useRestablecerPassword() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ usuarioId, password }: { usuarioId: string; password: string }) => {
      return fetchWithAuth(`/usuarios/${usuarioId}/password`, {
        method: 'PATCH',
        body: JSON.stringify({ password }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auditoria'] });
    },
  });
}
