import axios from 'axios';
import { auth } from '../firebase';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
});

// Attach Bearer token before every request
api.interceptors.request.use(async (config) => {
  const user = auth.currentUser;
  if (user) {
    const token = await user.getIdToken(false);
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 (bad/expired token) — redirect to login
// 403 (valid token but missing Firestore doc / wrong role) — let the page handle it
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ─── Notices ─────────────────────────────────────────────────────────────────
export const fetchNotices = (params = {}) => api.get('/notices', { params });
export const createNotice = (data) => api.post('/notices', data);
export const updateNotice = (id, data) => api.put(`/notices/${id}`, data);
export const deleteNotice = (id) => api.delete(`/notices/${id}`);

// ─── Events ──────────────────────────────────────────────────────────────────
export const fetchEvents = (params = {}) => api.get('/events', { params });
export const createEvent = (data) => api.post('/events', data);
export const updateEvent = (id, data) => api.put(`/events/${id}`, data);
export const deleteEvent = (id) => api.delete(`/events/${id}`);

// ─── FAQs ────────────────────────────────────────────────────────────────────
export const fetchFAQs = (params = {}) => api.get('/faqs', { params });
export const createFAQ = (data) => api.post('/faqs', data);
export const updateFAQ = (id, data) => api.put(`/faqs/${id}`, data);
export const deleteFAQ = (id) => api.delete(`/faqs/${id}`);

// ─── Timetable ───────────────────────────────────────────────────────────────
export const fetchTimetable = (params) => api.get('/timetable', { params });
export const fetchTimetableWeek = (params) => api.get('/timetable/week', { params });
export const updateTimetable = (docId, data) => api.put(`/timetable/${docId}`, data);

// ─── Users ───────────────────────────────────────────────────────────────────
export const fetchUsers = (params = {}) => api.get('/users', { params });
export const fetchUser = (uid) => api.get(`/users/${uid}`);
export const toggleUserStatus = (uid, isActive) => api.patch(`/users/${uid}/status`, { isActive });

// ─── Dashboard stats (parallel requests) ─────────────────────────────────────
export const fetchDashboardStats = async () => {
  // Use role-filtered calls and read `total` from the response —
  // never count the returned array (it's only 1 page of 20).
  const [studentsRes, facultyRes, noticesRes, eventsRes] = await Promise.allSettled([
    api.get('/users', { params: { role: 'student', page: 1 } }),
    api.get('/users', { params: { role: 'faculty', page: 1 } }),
    api.get('/notices'),
    api.get('/events'),
  ]);

  return {
    totalStudents:  studentsRes.status === 'fulfilled' ? studentsRes.value.data.data.total  : '—',
    totalFaculty:   facultyRes.status  === 'fulfilled' ? facultyRes.value.data.data.total   : '—',
    activeNotices:  noticesRes.status  === 'fulfilled' ? noticesRes.value.data.data.length  : '—',
    upcomingEvents: eventsRes.status   === 'fulfilled' ? eventsRes.value.data.data.length   : '—',
  };
};

export default api;
