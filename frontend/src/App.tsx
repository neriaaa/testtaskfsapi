import { useEffect, useState } from 'react';
import { getTickets, createTicket, updateStatus, deleteTicket } from './api/tickets';
import type { Ticket, Status, Priority, CreateTicketDTO } from './api/types';
import './App.css';

function App() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<Status | ''>('');
  const [priorityFilter, setPriorityFilter] = useState<Priority | ''>('');
  const [sortBy, setSortBy] = useState<'created_at' | 'priority'>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const [newTicket, setNewTicket] = useState<CreateTicketDTO>({ title: '', description: '', priority: 'normal' });
  const [adminPass, setAdminPass] = useState('');

  const fetchTickets = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getTickets({
        search: search || undefined,
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
        sort_by: sortBy,
        sort_order: sortOrder,
      });
      setTickets(data);
    } catch (err) {
      setError('Ошибка при загрузке заявок');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delay = setTimeout(() => {
      fetchTickets();
    }, 300);
    return () => clearTimeout(delay);
  }, [search, statusFilter, priorityFilter, sortBy, sortOrder]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createTicket(newTicket);
      setNewTicket({ title: '', description: '', priority: 'normal' });
      fetchTickets();
    } catch (err) {
      alert('Ошибка при создании заявки');
    }
  };

  const handleStatusChange = async (id: number, status: Status) => {
    try {
      await updateStatus(id, status);
      fetchTickets();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Ошибка изменения статуса');
    }
  };

  const handleDelete = async (id: number) => {
    if (!adminPass) {
      return alert('Введите пароль администратора в верхней панели');
    }
    const cleanPassword = adminPass.trim();
    try {
      const token = btoa(`admin:${cleanPassword}`);
      await deleteTicket(id, token);
      fetchTickets();
    } catch (err: any) {
      const serverMessage = err.response?.data?.detail;
      if (err.response?.status === 401) {
        alert('Неверный пароль администратора!');
      } else {
        alert(serverMessage || 'Системная ошибка');
      }
    }
  };

  return (
    <div className="container">
      <h2>Система управления заявками</h2>

      {/* Панель админа */}
      <div className="toolbar" style={{ backgroundColor: '#ffebe6', borderLeft: '3px solid #ff5630' }}>
        <span className="toolbar-title" style={{ color: '#bf2600' }}>Администрирование:</span>
        <input 
          type="password" 
          className="form-control"
          placeholder="Пароль (admin) для удаления" 
          value={adminPass} 
          onChange={(e) => setAdminPass(e.target.value)} 
          style={{ width: '250px' }}
        />
      </div>

      {/* Форма создания */}
      <form onSubmit={handleCreate} className="toolbar">
        <span className="toolbar-title">Новая заявка:</span>
        <input 
          required minLength={3} maxLength={120} 
          className="form-control"
          placeholder="Название (кратко)" 
          value={newTicket.title} 
          onChange={e => setNewTicket({...newTicket, title: e.target.value})} 
        />
        <input 
          maxLength={1000} 
          className="form-control expand"
          placeholder="Подробное описание" 
          value={newTicket.description || ''} 
          onChange={e => setNewTicket({...newTicket, description: e.target.value})} 
        />
        <select 
          className="form-control"
          value={newTicket.priority} 
          onChange={e => setNewTicket({...newTicket, priority: e.target.value as Priority})}
        >
          <option value="low">Приоритет: Low</option>
          <option value="normal">Приоритет: Normal</option>
          <option value="high">Приоритет: High</option>
        </select>
        <button type="submit" className="btn btn-primary">Создать</button>
      </form>

      {/* Фильтры */}
      <div className="toolbar">
        <span className="toolbar-title">Фильтры:</span>
        <input 
          className="form-control"
          placeholder="Поиск по тексту..." 
          value={search} 
          onChange={e => setSearch(e.target.value)} 
        />
        <select className="form-control" value={statusFilter} onChange={e => setStatusFilter(e.target.value as Status | '')}>
          <option value="">Все статусы</option>
          <option value="new">New</option>
          <option value="in progress">In Progress</option>
          <option value="done">Done</option>
        </select>
        <select className="form-control" value={priorityFilter} onChange={e => setPriorityFilter(e.target.value as Priority | '')}>
          <option value="">Все приоритеты</option>
          <option value="low">Low</option>
          <option value="normal">Normal</option>
          <option value="high">High</option>
        </select>
        
        <span className="toolbar-title" style={{ marginLeft: 'auto' }}>Сортировка:</span>
        <select className="form-control" value={sortBy} onChange={e => setSortBy(e.target.value as 'created_at' | 'priority')}>
          <option value="created_at">По дате</option>
          <option value="priority">По приоритету</option>
        </select>
        <select className="form-control" value={sortOrder} onChange={e => setSortOrder(e.target.value as 'asc' | 'desc')}>
          <option value="desc">По убыванию</option>
          <option value="asc">По возрастанию</option>
        </select>
      </div>

      {/* Таблица заявок */}
      {loading && <p style={{ color: '#5e6c84' }}>Загрузка данных...</p>}
      {error && <p style={{ color: '#de350b' }}>{error}</p>}
      
      {!loading && !error && tickets.length === 0 && (
        <p style={{ color: '#5e6c84', padding: '20px 0', textAlign: 'center' }}>
          Список пуст. Измените параметры фильтрации или создайте новую заявку.
        </p>
      )}

      {!loading && !error && tickets.length > 0 && (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th style={{ width: '50px' }}>ID</th>
                <th>Заявка</th>
                <th style={{ width: '100px' }}>Приоритет</th>
                <th style={{ width: '150px' }}>Дата создания</th>
                <th style={{ width: '130px' }}>Статус</th>
                <th style={{ width: '100px' }}>Действия</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map(ticket => (
                <tr key={ticket.id}>
                  <td style={{ color: '#5e6c84' }}>#{ticket.id}</td>
                  <td>
                    <p className="ticket-title">{ticket.title}</p>
                    <p className="ticket-desc" title={ticket.description || ''}>
                      {ticket.description || 'Нет описания'}
                    </p>
                  </td>
                  <td>
                    <span className={`tag tag-${ticket.priority}`}>
                      {ticket.priority}
                    </span>
                  </td>
                  <td style={{ color: '#5e6c84', fontSize: '12px' }}>
                    {new Date(ticket.created_at).toLocaleString('ru-RU')}
                  </td>
                  <td>
                    <select 
                      className="status-select"
                      value={ticket.status} 
                      disabled={ticket.status === 'done'}
                      onChange={(e) => handleStatusChange(ticket.id, e.target.value as Status)}
                    >
                      <option value="new">New</option>
                      <option value="in progress">In Progress</option>
                      <option value="done">Done</option>
                    </select>
                  </td>
                  <td>
                    <button 
                      onClick={() => handleDelete(ticket.id)} 
                      className="btn btn-danger"
                      disabled={ticket.status === 'done'}
                      title={ticket.status === 'done' ? 'Запрещено удалять выполненные' : 'Удалить'}
                    >
                      Удалить
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default App;