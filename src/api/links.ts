import api from './api';
import type { AdminLink, ChangeableLink, ReportReason } from '@/domains/links/types';
export const getLinks = () => api.get<ChangeableLink[]>('/links');
export const createLink = (destination: string, label: string) => api.post<ChangeableLink>('/links', { destination, label });
export const updateLink = (code: string, change: { destination?: string; label?: string; paused?: boolean }) => api.patch<ChangeableLink>(`/links/${code}`, change);
export const deleteLink = (code: string) => api.delete<null>(`/links/${code}`);
export const reportLink = (link: string, reason: ReportReason, details: string) => api.post<null>('/links/report', { link, reason, details });
export const getReviewLinks = (link: string) => api.get<AdminLink[]>(`/admin/links${link ? `?link=${encodeURIComponent(link)}` : ''}`);
export const moderateLink = (code: string, action: 'block' | 'unblock' | 'dismiss') => api.post<null>(`/admin/links/${code}`, { action });
