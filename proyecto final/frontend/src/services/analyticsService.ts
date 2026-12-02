import { VisitorAnalyticsDTO } from '../types/analytics';
import { apiRequest } from './api';

export const analyticsService = {
  getVisitors() {
    return apiRequest<VisitorAnalyticsDTO>('/analytics/visitors');
  },
  trackVisit() {
    return apiRequest<VisitorAnalyticsDTO>('/analytics/visit', {
      method: 'POST',
    });
  },
};
