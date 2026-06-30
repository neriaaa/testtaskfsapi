import { apiClient } from './client';
import type { Ticket, CreateTicketDTO, Status, Priority } from './types';

export interface GetTicketsParams {
  search?: string;
  status?: Status;
  priority?: Priority;
  sort_by?: 'created_at' | 'priority';
  sort_order?: 'asc' | 'desc';
}

export const getTickets = async (params: GetTicketsParams) => {
  const { data } = await apiClient.get<Ticket[]>('/tickets/', { params });
  return data;
};

export const createTicket = async (ticket: CreateTicketDTO) => {
  const { data } = await apiClient.post<Ticket>('/tickets/', ticket);
  return data;
};

export const updateStatus = async (id: number, status: Status) => {
  const { data } = await apiClient.patch<Ticket>(`/tickets/${id}/status`, { status });
  return data;
};

export const deleteTicket = async (id: number, token: string) => {
  const { data } = await apiClient.delete(`/tickets/${id}`, {
    headers: { Authorization: `Basic ${token}` },
  });
  return data;
};