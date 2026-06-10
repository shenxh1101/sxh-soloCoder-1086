export interface User {
  id: string;
  name: string;
  avatar: string;
  role: 'member' | 'admin';
  currentFocus: string;
  availableHours: string;
  status: 'online' | 'busy' | 'offline';
  timezone: string;
}

export interface Post {
  id: string;
  userId: string;
  content: string;
  project: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  createdAt: string;
}

export interface TopicOption {
  text: string;
  votes: string[];
}

export interface Topic {
  id: string;
  userId: string;
  title: string;
  description: string;
  project: string;
  status: 'open' | 'voting' | 'resolved' | 'stagnant';
  options: TopicOption[];
  createdAt: string;
  lastActivityAt: string;
  daysStagnant: number;
}

export interface Vote {
  id: string;
  topicId: string;
  userId: string;
  optionIndex: number;
  comment: string;
  createdAt: string;
}

export interface Comment {
  id: string;
  topicId: string;
  userId: string;
  content: string;
  createdAt: string;
}

export interface Decision {
  id: string;
  topicId: string;
  ownerId: string;
  title: string;
  conclusion: string;
  project: string;
  deadline: string;
  reminderTime: string;
  status: 'pending' | 'in-progress' | 'completed' | 'overdue';
  isFavorite: boolean;
  createdAt: string;
}

export type NotificationType = 'mention' | 'topic-update' | 'decision' | 'deadline' | 'stagnant';

export interface NotificationSettings {
  mention: boolean;
  'topic-update': boolean;
  decision: boolean;
  deadline: boolean;
  stagnant: boolean;
}

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  content: string;
  relatedId: string;
  isRead: boolean;
  createdAt: string;
}

export interface ProjectWeeklyData {
  project: string;
  posts: Post[];
  topicsOpen: Topic[];
  topicsResolved: Topic[];
  decisions: Decision[];
  overdueDecisions: Decision[];
}

export interface WeeklyReport {
  weekStart: string;
  weekEnd: string;
  decisions: Decision[];
  posts: Post[];
  topicsCreated: number;
  topicsResolved: number;
  favoriteDecisions: Decision[];
  projectData: ProjectWeeklyData[];
  summary: string;
}

export type PageType = 'feed' | 'topics' | 'decisions' | 'team' | 'notifications';
