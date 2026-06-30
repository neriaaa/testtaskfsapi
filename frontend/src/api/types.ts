export type Status = 'new' | 'in progress' | 'done';
export type Priority = 'low' | 'normal' | 'high';

export interface Ticket {
  id: number;
  title: string;
  description: string | null;
  status: Status;
  priority: Priority;
  created_at: string;
  updated_at: string;
}

export interface CreateTicketDTO {
  title: string;
  description?: string;
  priority: Priority;
}