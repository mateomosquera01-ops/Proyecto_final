export interface VisitorDayPoint {
  date: string;
  label: string;
  visitors: number;
  catalogViews: number;
}

export interface VisitorAnalyticsDTO {
  totalVisitors: number;
  todayVisitors: number;
  growthPercent: number;
  timeline: VisitorDayPoint[];
}
