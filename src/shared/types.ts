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
  ownerHistory: { ownerId: string; changedAt: string; changedBy: string }[];
}

export type NotificationType = 'mention' | 'topic-update' | 'decision' | 'deadline' | 'stagnant';
export type DeadlineSubtype = 'advance' | 'today' | 'overdue';

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  subtype?: DeadlineSubtype;
  title: string;
  content: string;
  relatedId: string;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationSettings {
  mention: boolean;
  'topic-update': boolean;
  decision: boolean;
  'deadline-advance': boolean;
  'deadline-today': boolean;
  'deadline-overdue': boolean;
  stagnant: boolean;
}

export interface ProjectWeeklyData {
  posts: Post[];
  topics: Topic[];
  decisions: Decision[];
  newOverdueDecisions: Decision[];
  allOverdueDecisions: Decision[];
}

export interface OwnerWeeklyData {
  ownerId: string;
  posts: Post[];
  topics: Topic[];
  decisions: Decision[];
  newOverdueDecisions: Decision[];
  allOverdueDecisions: Decision[];
}

export interface WeeklyReport {
  weekRange: string;
  weekStart: string;
  weekEnd: string;
  totalPosts: number;
  newTopics: number;
  resolvedTopics: number;
  totalDecisions: number;
  totalOverdue: number;
  projects: Record<string, ProjectWeeklyData>;
  ownerGroups: Record<string, OwnerWeeklyData>;
  topPicks: { id: string; title: string; summary: string; project: string; createdAt: string }[];
}

export interface MigrationResult {
  topicsNeedProject: { id: string; title: string }[];
  decisionsNeedProject: { id: string; title: string }[];
  decisionsNeedReminder: { id: string; title: string }[];
  previousVersion?: number;
  currentVersion?: number;
  migratedCount?: number;
}

export type TimelineEventType = 'post' | 'topic' | 'vote' | 'decision' | 'owner-change' | 'status-change' | 'overdue';

export interface TimelineEvent {
  id: string;
  type: TimelineEventType;
  date: string;
  title: string;
  content: string;
  relatedId: string;
  userId?: string;
  ownerId?: string;
  status?: string;
  optionIndex?: number;
  optionText?: string;
  voteUsers?: string[];
  comment?: string;
}

export interface OwnerChangeAnalysis {
  previousOwnerId: string;
  newOwnerId: string;
  changedAt: string;
  daysToCompleteAfterChange: number | null;
  becameOverdueAfterChange: boolean;
  statusAtChange: Decision['status'];
  finalStatus: Decision['status'];
}

export interface VoteImpactAnalysis {
  topicId: string;
  topicTitle: string;
  winningOptionIndex: number;
  winningOptionText: string;
  winningVotes: number;
  totalVotes: number;
  margin: number;
  keyVoters: string[];
  ledToDecision: boolean;
  decisionId?: string;
  decisionTitle?: string;
}

export interface RetrospectiveActionItem {
  id: string;
  type: 'risk' | 'followup' | 'suggestion';
  title: string;
  description: string;
  relatedType: 'decision' | 'topic';
  relatedId: string;
  relatedTitle: string;
  suggestedOwnerId?: string;
  priority: 'high' | 'medium' | 'low';
}

export interface ProjectRetrospective {
  project: string;
  duration: {
    startDate: string;
    endDate: string;
    totalDays: number;
  };
  phaseSummary: {
    discussionPhase: {
      topicCount: number;
      activeTopics: Topic[];
      resolvedTopics: Topic[];
      stagnantTopics: Topic[];
      topDiscussedTopics: { topic: Topic; commentCount: number }[];
    };
    votingPhase: {
      totalVotes: number;
      voteImpacts: VoteImpactAnalysis[];
      unanimousVotes: VoteImpactAnalysis[];
      closeVotes: VoteImpactAnalysis[];
    };
    executionPhase: {
      decisionCount: number;
      completedCount: number;
      overdueCount: number;
      inProgressCount: number;
      pendingCount: number;
      avgDaysToComplete: number | null;
      ownerChanges: OwnerChangeAnalysis[];
      slowProgressOwnerChanges: OwnerChangeAnalysis[];
    };
  };
  keyMilestones: TimelineEvent[];
  actionItems: RetrospectiveActionItem[];
  participants: {
    userId: string;
    postCount: number;
    topicCount: number;
    voteCount: number;
    decisionCount: number;
    commentCount: number;
  }[];
  overallInsights: string[];
}

export interface WeeklyReportTemplate {
  id: string;
  name: string;
  sections: {
    topPicks: boolean;
    posts: boolean;
    topics: boolean;
    decisions: boolean;
    newOverdue: boolean;
    allOverdue: boolean;
    overview: boolean;
  };
  groupBy: 'project' | 'owner';
  includeOverdueDetails: boolean;
  selectedProjects: string[] | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PageType = 'feed' | 'topics' | 'decisions' | 'team' | 'notifications';
