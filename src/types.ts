export type Role = 'admin' | 'presenter' | 'manager' | 'member';
export type RAG = 'red' | 'amber' | 'green';
export type PointType = 'Highlight' | 'Lowlight' | 'Key discussion point';
export type TaskStatus = 'Not started' | 'In progress' | 'On hold' | 'Completed';

export interface Location {
  code: string;
  country: string;
  state: string;
  city: string;
  location: string;
  building: string;
  floor?: string;
  active: boolean;
}

export interface User {
  username: string;
  name: string;
  email: string;
  role: Role;
  locationCode?: string;
}

export interface Hold {
  id: string;
  from: string; // YYYY-MM-DD
  to?: string;
  dependency: string;
}

export interface Task {
  id: string;
  locationCode: string;
  pointType: PointType;
  title: string;
  status: TaskStatus;
  startDate: string;
  targetDate: string;
  completionDate?: string;
  buildings?: string; // one or more, e.g. "Chennai One / Featherlite"
  remarks?: string;
  holds: Hold[];
  updates: Record<string, string>; // weekId -> this week's update text
  createdBy: string;
  createdWeek: string;
}

export interface LocationWeek {
  weekId: string;
  locationCode: string;
  status: RAG;
  submittedBy?: string;
  submittedAt?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  sentBack?: boolean;
  managerComment?: string;
}

export interface AfiUpdate {
  id: string;
  weekId: string;
  title: string;
  body: string;
}

export interface Settings {
  submitDue: { day: number; time: string }; // day offset from meeting Wed (-1 = Tue)
  reviewDue: { day: number; time: string };
  lockTime: string; // on meeting day
  meetingEnd: string;
}

export interface DB {
  version: number;
  locations: Location[];
  users: User[];
  tasks: Task[];
  locationWeeks: LocationWeek[];
  afiUpdates: AfiUpdate[];
  settings: Settings;
}
