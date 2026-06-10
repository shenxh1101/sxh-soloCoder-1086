import { create } from 'zustand';
import type {
  User, Post, Topic, Decision, Notification, Comment,
  NotificationSettings, TimelineEvent, MigrationResult
} from '../shared/types';
import { mockUsers, mockPosts, mockTopics, mockDecisions, mockNotifications, mockComments } from '../utils/mockData';
import { loadFromStorage, saveToStorage, getCurrentUserId, runMigrations } from '../utils/storage';
import { generateId, getDaysStagnant } from '../utils/dateUtils';

const defaultNotificationSettings: NotificationSettings = {
  mention: true,
  'topic-update': true,
  decision: true,
  'deadline-advance': true,
  'deadline-today': true,
  'deadline-overdue': true,
  stagnant: true,
};

interface StoreState {
  currentUserId: string;
  users: User[];
  posts: Post[];
  topics: Topic[];
  decisions: Decision[];
  notifications: Notification[];
  comments: Comment[];
  notificationSettings: NotificationSettings;
  migrationResult: MigrationResult | null;

  getCurrentUser: () => User | undefined;
  getUserById: (id: string) => User | undefined;
  runDataMigrations: () => void;

  addPost: (content: string, project: string, priority: Post['priority']) => void;

  addTopic: (title: string, description: string, project: string, options: string[]) => void;
  voteTopic: (topicId: string, optionIndex: number, comment: string) => void;
  addComment: (topicId: string, content: string) => void;
  resolveTopic: (topicId: string, conclusion: string, ownerId: string, deadline: string, reminderTime: string) => void;
  checkStagnantTopics: () => void;
  updateTopicProject: (topicId: string, project: string) => void;
  getTopicVoteDetails: (topicId: string) => {
    optionIndex: number;
    optionText: string;
    voters: User[];
    latestComment: Comment | null;
  }[];

  toggleFavorite: (decisionId: string) => void;
  updateDecisionStatus: (decisionId: string, status: Decision['status']) => void;
  updateDecisionOwner: (decisionId: string, newOwnerId: string) => void;
  updateDecisionProject: (decisionId: string, project: string) => void;
  updateDecisionReminder: (decisionId: string, reminderTime: string) => void;
  checkDeadlineReminders: () => void;
  getProjectTimeline: (project: string) => TimelineEvent[];

  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  getUnreadCount: () => number;
  updateNotificationSettings: (settings: NotificationSettings) => void;
  shouldNotify: (type: Notification['type'], subtype?: Notification['subtype']) => boolean;

  updateCurrentUserFocus: (focus: string) => void;
  dismissMigrationWarning: () => void;
}

export const useStore = create<StoreState>((set, get) => ({
  currentUserId: getCurrentUserId(),
  users: loadFromStorage<User[]>('users', mockUsers),
  posts: loadFromStorage<Post[]>('posts', mockPosts),
  topics: loadFromStorage<Topic[]>('topics', mockTopics),
  decisions: loadFromStorage<Decision[]>('decisions', mockDecisions),
  notifications: loadFromStorage<Notification[]>('notifications', mockNotifications),
  comments: loadFromStorage<Comment[]>('comments', mockComments),
  notificationSettings: loadFromStorage<NotificationSettings>('notificationSettings', defaultNotificationSettings),
  migrationResult: null,

  getCurrentUser: () => {
    const { currentUserId, users } = get();
    return users.find(u => u.id === currentUserId);
  },

  getUserById: (id) => {
    return get().users.find(u => u.id === id);
  },

  runDataMigrations: () => {
    const result = runMigrations();
    const hasMissingFields =
      result.topicsNeedProject.length > 0 ||
      result.decisionsNeedProject.length > 0 ||
      result.decisionsNeedReminder.length > 0;

    if (hasMissingFields) {
      set({ migrationResult: result });
    }

    const { topics, decisions, notificationSettings } = get();
    const refreshedTopics = loadFromStorage<Topic[]>('topics', topics);
    const refreshedDecisions = loadFromStorage<Decision[]>('decisions', decisions);
    const refreshedSettings = loadFromStorage<NotificationSettings>('notificationSettings', notificationSettings);
    set({
      topics: refreshedTopics,
      decisions: refreshedDecisions,
      notificationSettings: refreshedSettings,
    });
  },

  dismissMigrationWarning: () => {
    set({ migrationResult: null });
  },

  addPost: (content, project, priority) => {
    const { currentUserId, posts } = get();
    const newPost: Post = {
      id: `post_${generateId()}`,
      userId: currentUserId,
      content,
      project,
      priority,
      createdAt: new Date().toISOString(),
    };
    const updatedPosts = [newPost, ...posts];
    set({ posts: updatedPosts });
    saveToStorage('posts', updatedPosts);
  },

  addTopic: (title, description, project, options) => {
    const { currentUserId, topics, notifications, users, notificationSettings } = get();
    const now = new Date().toISOString();
    const newTopic: Topic = {
      id: `topic_${generateId()}`,
      userId: currentUserId,
      title,
      description,
      project,
      status: 'open',
      options: options.map(text => ({ text, votes: [] })),
      createdAt: now,
      lastActivityAt: now,
      daysStagnant: 0,
    };
    const updatedTopics = [newTopic, ...topics];

    const currentUser = users.find(u => u.id === currentUserId);
    const newNotifications: Notification[] = users
      .filter(u => u.id !== currentUserId && notificationSettings['topic-update'])
      .map(u => ({
        id: `notif_${generateId()}`,
        userId: u.id,
        type: 'topic-update' as const,
        title: `${currentUser?.name || '有人'} 创建了新议题`,
        content: `"${title}" 需要大家的意见和投票。`,
        relatedId: newTopic.id,
        isRead: false,
        createdAt: now,
      }));

    const updatedNotifications = [...newNotifications, ...notifications];

    set({ topics: updatedTopics, notifications: updatedNotifications });
    saveToStorage('topics', updatedTopics);
    saveToStorage('notifications', updatedNotifications);
  },

  voteTopic: (topicId, optionIndex, comment) => {
    const { currentUserId, topics, comments, notifications, users, notificationSettings } = get();
    const now = new Date().toISOString();

    const updatedTopics = topics.map(topic => {
      if (topic.id !== topicId) return topic;

      const previousVoteIndex = topic.options.findIndex(opt => opt.votes.includes(currentUserId));
      const isChangingVote = previousVoteIndex >= 0 && previousVoteIndex !== optionIndex;
      const isSameOption = previousVoteIndex === optionIndex;

      if (isSameOption) return { ...topic, lastActivityAt: now, daysStagnant: 0 };

      const newOptions = topic.options.map((opt, idx) => {
        let votes = [...opt.votes];
        if (isChangingVote) {
          votes = votes.filter(v => v !== currentUserId);
        }
        if (idx === optionIndex) {
          if (!votes.includes(currentUserId)) {
            votes.push(currentUserId);
          }
        }
        return { ...opt, votes };
      });

      const totalVotes = newOptions.reduce((sum, opt) => sum + opt.votes.length, 0);
      const newStatus: Topic['status'] = totalVotes >= Math.ceil(users.length * 0.5) ? 'voting' : 'open';

      return {
        ...topic,
        options: newOptions,
        status: newStatus,
        lastActivityAt: now,
        daysStagnant: 0,
      };
    });

    let updatedComments = comments;
    if (comment.trim()) {
      const topic = topics.find(t => t.id === topicId);
      const selectedOption = topic?.options[optionIndex];
      const newComment: Comment = {
        id: `comment_${generateId()}`,
        topicId,
        userId: currentUserId,
        content: `【投给"${selectedOption?.text || ''}"】${comment}`,
        createdAt: now,
      };
      updatedComments = [...comments, newComment];
    }

    const topic = topics.find(t => t.id === topicId);
    const voter = users.find(u => u.id === currentUserId);
    if (topic && topic.userId !== currentUserId && notificationSettings['topic-update']) {
      const newNotification: Notification = {
        id: `notif_${generateId()}`,
        userId: topic.userId,
        type: 'topic-update',
        title: `${voter?.name || '有人'} 对你的议题投票`,
        content: `"${topic.title}" 有了新的投票。`,
        relatedId: topicId,
        isRead: false,
        createdAt: now,
      };
      const updatedNotifications = [newNotification, ...notifications];
      set({ notifications: updatedNotifications });
      saveToStorage('notifications', updatedNotifications);
    }

    set({ topics: updatedTopics, comments: updatedComments });
    saveToStorage('topics', updatedTopics);
    saveToStorage('comments', updatedComments);
  },

  getTopicVoteDetails: (topicId) => {
    const { topics, comments, users } = get();
    const topic = topics.find(t => t.id === topicId);
    if (!topic) return [];

    const topicComments = comments.filter(c => c.topicId === topicId);

    return topic.options.map((option, idx) => {
      const voters = option.votes.map(v => users.find(u => u.id === v)).filter(Boolean) as User[];
      const voterComments = topicComments.filter(c => {
        const voterId = c.userId;
        const isVoteComment = c.content.startsWith('【投给');
        const matchesOption = c.content.includes(`"${option.text}"`);
        return isVoteComment && matchesOption && option.votes.includes(voterId);
      });
      const latestComment = voterComments.length > 0
        ? voterComments.reduce((latest, curr) =>
            new Date(curr.createdAt) > new Date(latest.createdAt) ? curr : latest
          )
        : null;

      return {
        optionIndex: idx,
        optionText: option.text,
        voters,
        latestComment,
      };
    });
  },

  addComment: (topicId, content) => {
    const { currentUserId, comments, topics, notifications, users, notificationSettings } = get();
    const now = new Date().toISOString();

    const newComment: Comment = {
      id: `comment_${generateId()}`,
      topicId,
      userId: currentUserId,
      content,
      createdAt: now,
    };
    const updatedComments = [...comments, newComment];

    const updatedTopics = topics.map(topic => {
      if (topic.id !== topicId) return topic;
      return { ...topic, lastActivityAt: now, daysStagnant: 0 };
    });

    const topic = topics.find(t => t.id === topicId);
    const commenter = users.find(u => u.id === currentUserId);
    if (topic && topic.userId !== currentUserId && notificationSettings['topic-update']) {
      const newNotification: Notification = {
        id: `notif_${generateId()}`,
        userId: topic.userId,
        type: 'topic-update',
        title: `${commenter?.name || '有人'} 对你的议题发表了意见`,
        content: content.slice(0, 50) + (content.length > 50 ? '...' : ''),
        relatedId: topicId,
        isRead: false,
        createdAt: now,
      };
      const updatedNotifications = [newNotification, ...notifications];
      set({ notifications: updatedNotifications });
      saveToStorage('notifications', updatedNotifications);
    }

    set({ comments: updatedComments, topics: updatedTopics });
    saveToStorage('comments', updatedComments);
    saveToStorage('topics', updatedTopics);
  },

  resolveTopic: (topicId, conclusion, ownerId, deadline, reminderTime) => {
    const { topics, decisions, notifications, users, notificationSettings } = get();
    const now = new Date().toISOString();

    const updatedTopics = topics.map(topic => {
      if (topic.id !== topicId) return topic;
      return { ...topic, status: 'resolved' as const, lastActivityAt: now };
    });

    const topic = topics.find(t => t.id === topicId);
    const newDecision: Decision = {
      id: `decision_${generateId()}`,
      topicId,
      ownerId,
      title: topic?.title || '新决策',
      conclusion,
      project: topic?.project || '产品规划',
      deadline,
      reminderTime,
      status: 'pending',
      isFavorite: false,
      createdAt: now,
      ownerHistory: [
        { ownerId, changedAt: now, changedBy: get().currentUserId },
      ],
    };
    const updatedDecisions = [newDecision, ...decisions];

    const owner = users.find(u => u.id === ownerId);
    const newNotifications: Notification[] = [];

    if (notificationSettings.decision) {
      newNotifications.push({
        id: `notif_${generateId()}`,
        userId: ownerId,
        type: 'decision',
        title: '你被指定为决策负责人',
        content: `"${newDecision.title}" 的负责人是你，请关注进度。`,
        relatedId: newDecision.id,
        isRead: false,
        createdAt: now,
      });
    }

    users
      .filter(u => u.id !== ownerId && notificationSettings.decision)
      .forEach(u => {
        newNotifications.push({
          id: `notif_${generateId()}`,
          userId: u.id,
          type: 'decision',
          title: '新决策已形成',
          content: `"${newDecision.title}" 已决议，负责人：${owner?.name}。`,
          relatedId: newDecision.id,
          isRead: false,
          createdAt: now,
        });
      });

    const updatedNotifications = [...newNotifications, ...notifications];

    set({ topics: updatedTopics, decisions: updatedDecisions, notifications: updatedNotifications });
    saveToStorage('topics', updatedTopics);
    saveToStorage('decisions', updatedDecisions);
    saveToStorage('notifications', updatedNotifications);
  },

  checkStagnantTopics: () => {
    const { topics, notifications, users, notificationSettings } = get();
    const now = new Date().toISOString();
    const stagnantThreshold = 3;

    let updatedTopics = [...topics];
    const newNotifications: Notification[] = [];

    updatedTopics = updatedTopics.map(topic => {
      if (topic.status === 'resolved') return topic;

      const daysStagnant = getDaysStagnant(topic.lastActivityAt);
      const shouldNotify = daysStagnant >= stagnantThreshold && topic.daysStagnant < stagnantThreshold;

      if (shouldNotify && notificationSettings.stagnant) {
        newNotifications.push({
          id: `notif_${generateId()}`,
          userId: topic.userId,
          type: 'stagnant',
          title: '议题长时间未响应',
          content: `"${topic.title}" 已 ${daysStagnant} 天没有活动，建议跟进或关闭。`,
          relatedId: topic.id,
          isRead: false,
          createdAt: now,
        });
      }

      return {
        ...topic,
        daysStagnant,
        status: daysStagnant >= 7 ? 'stagnant' as const : topic.status,
      };
    });

    if (newNotifications.length > 0) {
      const updatedNotifications = [...newNotifications, ...notifications];
      set({ topics: updatedTopics, notifications: updatedNotifications });
      saveToStorage('topics', updatedTopics);
      saveToStorage('notifications', updatedNotifications);
    } else {
      set({ topics: updatedTopics });
      saveToStorage('topics', updatedTopics);
    }
  },

  updateTopicProject: (topicId, project) => {
    const { topics, migrationResult } = get();
    const updatedTopics = topics.map(t => {
      if (t.id !== topicId) return t;
      return { ...t, project };
    });
    set({ topics: updatedTopics });
    saveToStorage('topics', updatedTopics);

    if (migrationResult) {
      const updated = {
        ...migrationResult,
        topicsNeedProject: migrationResult.topicsNeedProject.filter(x => x.id !== topicId),
      };
      set({ migrationResult: updated });
    }
  },

  toggleFavorite: (decisionId) => {
    const { decisions } = get();
    const updatedDecisions = decisions.map(d => {
      if (d.id !== decisionId) return d;
      return { ...d, isFavorite: !d.isFavorite };
    });
    set({ decisions: updatedDecisions });
    saveToStorage('decisions', updatedDecisions);
  },

  updateDecisionStatus: (decisionId, status) => {
    const { decisions, notifications, currentUserId, users, notificationSettings } = get();
    const now = new Date().toISOString();

    const updatedDecisions = decisions.map(d => {
      if (d.id !== decisionId) return d;
      return { ...d, status };
    });

    const decision = decisions.find(d => d.id === decisionId);
    if (decision && decision.ownerId !== currentUserId && notificationSettings.decision) {
      const updater = users.find(u => u.id === currentUserId);
      const newNotification: Notification = {
        id: `notif_${generateId()}`,
        userId: decision.ownerId,
        type: 'decision',
        title: '决策状态已更新',
        content: `${updater?.name || '有人'} 更新了 "${decision.title}" 的状态为：${status}。`,
        relatedId: decisionId,
        isRead: false,
        createdAt: now,
      };
      const updatedNotifications = [newNotification, ...notifications];
      set({ decisions: updatedDecisions, notifications: updatedNotifications });
      saveToStorage('notifications', updatedNotifications);
    } else {
      set({ decisions: updatedDecisions });
    }

    saveToStorage('decisions', updatedDecisions);
  },

  updateDecisionOwner: (decisionId, newOwnerId) => {
    const { decisions, notifications, currentUserId, users, notificationSettings } = get();
    const now = new Date().toISOString();

    const updatedDecisions = decisions.map(d => {
      if (d.id !== decisionId) return d;
      return {
        ...d,
        ownerId: newOwnerId,
        ownerHistory: [
          ...d.ownerHistory,
          { ownerId: newOwnerId, changedAt: now, changedBy: currentUserId },
        ],
      };
    });

    const decision = decisions.find(d => d.id === decisionId);
    const newOwner = users.find(u => u.id === newOwnerId);
    const changer = users.find(u => u.id === currentUserId);
    if (decision && notificationSettings.decision) {
      const notificationsToAdd: Notification[] = [];

      if (newOwnerId !== currentUserId && notificationSettings.decision) {
        notificationsToAdd.push({
          id: `notif_${generateId()}`,
          userId: newOwnerId,
          type: 'decision',
          title: '你被指定为新的决策负责人',
          content: `${changer?.name || '有人'} 将 "${decision.title}" 的负责人更换为你。`,
          relatedId: decisionId,
          isRead: false,
          createdAt: now,
        });
      }

      if (decision.ownerId !== currentUserId && decision.ownerId !== newOwnerId && notificationSettings.decision) {
        notificationsToAdd.push({
          id: `notif_${generateId()}`,
          userId: decision.ownerId,
          type: 'decision',
          title: '决策负责人已变更',
          content: `${changer?.name || '有人'} 将 "${decision.title}" 的负责人更换为 ${newOwner?.name}。`,
          relatedId: decisionId,
          isRead: false,
          createdAt: now,
        });
      }

      if (notificationsToAdd.length > 0) {
        const updatedNotifications = [...notificationsToAdd, ...notifications];
        set({ decisions: updatedDecisions, notifications: updatedNotifications });
        saveToStorage('notifications', updatedNotifications);
      } else {
        set({ decisions: updatedDecisions });
      }
    } else {
      set({ decisions: updatedDecisions });
    }

    saveToStorage('decisions', updatedDecisions);
  },

  updateDecisionProject: (decisionId, project) => {
    const { decisions, migrationResult } = get();
    const updatedDecisions = decisions.map(d => {
      if (d.id !== decisionId) return d;
      return { ...d, project };
    });
    set({ decisions: updatedDecisions });
    saveToStorage('decisions', updatedDecisions);

    if (migrationResult) {
      const updated = {
        ...migrationResult,
        decisionsNeedProject: migrationResult.decisionsNeedProject.filter(x => x.id !== decisionId),
      };
      set({ migrationResult: updated });
    }
  },

  updateDecisionReminder: (decisionId, reminderTime) => {
    const { decisions, migrationResult } = get();
    const updatedDecisions = decisions.map(d => {
      if (d.id !== decisionId) return d;
      return { ...d, reminderTime };
    });
    set({ decisions: updatedDecisions });
    saveToStorage('decisions', updatedDecisions);

    if (migrationResult) {
      const updated = {
        ...migrationResult,
        decisionsNeedReminder: migrationResult.decisionsNeedReminder.filter(x => x.id !== decisionId),
      };
      set({ migrationResult: updated });
    }
  },

  checkDeadlineReminders: () => {
    const { decisions, notifications, users, notificationSettings } = get();
    const now = new Date();
    const nowIso = now.toISOString();

    const newNotifications: Notification[] = [];
    const updatedDecisions = decisions.map(d => {
      if (d.status === 'completed') return d;

      const deadline = new Date(d.deadline);
      const reminderTime = d.reminderTime ? new Date(d.reminderTime) : null;
      const diffMs = deadline.getTime() - now.getTime();
      const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

      let newStatus = d.status;
      let subtype: 'advance' | 'today' | 'overdue' | undefined;
      let shouldNotify = false;

      if (diffDays < 0 && d.status !== 'overdue') {
        newStatus = 'overdue';
        subtype = 'overdue';
        shouldNotify = true;
      } else if (diffDays === 0 && diffHours >= 0) {
        subtype = 'today';
        shouldNotify = true;
      } else if (reminderTime && now >= reminderTime && diffDays > 0) {
        subtype = 'advance';
        shouldNotify = true;
      } else if (diffDays > 0 && diffDays <= 3 && !d.reminderTime) {
        subtype = 'advance';
        shouldNotify = true;
      }

      const alreadyNotified = notifications.some(
        n => n.relatedId === d.id && n.type === 'deadline' &&
          n.subtype === subtype &&
          new Date(n.createdAt).toDateString() === now.toDateString()
      );

      if (shouldNotify && !alreadyNotified) {
        const settingKey = subtype === 'advance' ? 'deadline-advance'
          : subtype === 'today' ? 'deadline-today'
          : 'deadline-overdue';

        if (notificationSettings[settingKey]) {
          const owner = users.find(u => u.id === d.ownerId);
          let title = '';
          let content = '';

          if (subtype === 'overdue') {
            title = '决策已逾期';
            content = `"${d.title}" 已逾期 ${Math.abs(diffDays)} 天，负责人：${owner?.name}，请尽快处理。`;
          } else if (subtype === 'today') {
            title = '决策今天截止';
            content = `"${d.title}" 今天截止，负责人：${owner?.name}，请确认进度。`;
          } else {
            title = '决策截止日期临近';
            content = `"${d.title}" 还剩 ${diffDays} 天截止，负责人：${owner?.name}，请关注进度。`;
          }

          newNotifications.push({
            id: `notif_${generateId()}`,
            userId: d.ownerId,
            type: 'deadline',
            subtype,
            title,
            content,
            relatedId: d.id,
            isRead: false,
            createdAt: nowIso,
          });
        }
      }

      return { ...d, status: newStatus };
    });

    if (newNotifications.length > 0) {
      const updatedNotifications = [...newNotifications, ...notifications];
      set({ decisions: updatedDecisions, notifications: updatedNotifications });
      saveToStorage('decisions', updatedDecisions);
      saveToStorage('notifications', updatedNotifications);
    } else {
      set({ decisions: updatedDecisions });
      saveToStorage('decisions', updatedDecisions);
    }
  },

  getProjectTimeline: (project): TimelineEvent[] => {
    const { posts, topics, decisions, comments, users } = get();
    const events: TimelineEvent[] = [];

    posts
      .filter(p => p.project === project)
      .forEach(p => {
        const author = users.find(u => u.id === p.userId);
        events.push({
          id: `post_${p.id}`,
          type: 'post',
          date: p.createdAt,
          title: `${author?.name || '某人'} 发布了动态`,
          content: p.content,
          relatedId: p.id,
          userId: p.userId,
        });
      });

    topics
      .filter(t => t.project === project)
      .forEach(t => {
        const author = users.find(u => u.id === t.userId);
        events.push({
          id: `topic_${t.id}`,
          type: 'topic',
          date: t.createdAt,
          title: `${author?.name || '某人'} 创建了议题`,
          content: t.title,
          relatedId: t.id,
          userId: t.userId,
        });

        t.options.forEach((opt, optIdx) => {
          opt.votes.forEach(voterId => {
            const voter = users.find(u => u.id === voterId);
            const voteComment = comments.find(c =>
              c.topicId === t.id &&
              c.userId === voterId &&
              c.content.includes(`"${opt.text}"`)
            );
            events.push({
              id: `vote_${t.id}_${optIdx}_${voterId}`,
              type: 'vote',
              date: voteComment?.createdAt || t.lastActivityAt,
              title: `${voter?.name || '某人'} 投了票`,
              content: opt.text,
              relatedId: t.id,
              userId: voterId,
              optionIndex: optIdx,
              optionText: opt.text,
              comment: voteComment?.content.replace(/^【投给"[^"]*"】/, '').trim(),
            });
          });
        });

        const resolvedOption = t.options.reduce(
          (max, opt) => opt.votes.length > (max?.votes.length || 0) ? opt : max,
          null as Topic['options'][0] | null
        );

        if (t.status === 'resolved' && resolvedOption) {
          events.push({
            id: `resolve_${t.id}`,
            type: 'decision',
            date: t.lastActivityAt,
            title: '议题已决议',
            content: `${t.title}\n最终选择：${resolvedOption.text}（${resolvedOption.votes.length} 票）`,
            relatedId: t.id,
            voteUsers: resolvedOption.votes,
          });
        }
      });

    decisions
      .filter(d => d.project === project)
      .forEach(d => {
        const owner = users.find(u => u.id === d.ownerId);
        events.push({
          id: `decision_${d.id}`,
          type: 'decision',
          date: d.createdAt,
          title: `决策：${d.title}`,
          content: d.conclusion,
          relatedId: d.id,
          ownerId: d.ownerId,
        });

        d.ownerHistory.forEach(h => {
          if (h.changedAt !== d.createdAt) {
            const changer = users.find(u => u.id === h.changedBy);
            const newOwner = users.find(u => u.id === h.ownerId);
            events.push({
              id: `owner_${d.id}_${h.changedAt}`,
              type: 'owner-change',
              date: h.changedAt,
              title: '负责人变更',
              content: `${changer?.name || '某人'} 将负责人更换为 ${newOwner?.name}`,
              relatedId: d.id,
              ownerId: h.ownerId,
            });
          }
        });

        if (d.status === 'completed') {
          events.push({
            id: `status_${d.id}_done`,
            type: 'status-change',
            date: d.createdAt,
            title: '决策已完成',
            content: d.title,
            relatedId: d.id,
            status: 'completed',
          });
        } else if (d.status === 'overdue') {
          events.push({
            id: `status_${d.id}_overdue`,
            type: 'overdue',
            date: d.deadline,
            title: '决策已逾期',
            content: `${d.title}（负责人：${owner?.name}）`,
            relatedId: d.id,
            status: 'overdue',
          });
        } else if (d.status === 'in-progress') {
          events.push({
            id: `status_${d.id}_progress`,
            type: 'status-change',
            date: d.createdAt,
            title: '决策进行中',
            content: d.title,
            relatedId: d.id,
            status: 'in-progress',
          });
        }
      });

    return events.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  },

  markNotificationRead: (notificationId) => {
    const { notifications } = get();
    const updatedNotifications = notifications.map(n => {
      if (n.id !== notificationId) return n;
      return { ...n, isRead: true };
    });
    set({ notifications: updatedNotifications });
    saveToStorage('notifications', updatedNotifications);
  },

  markAllNotificationsRead: () => {
    const { notifications, currentUserId, notificationSettings } = get();
    const updatedNotifications = notifications.map(n => {
      if (n.userId !== currentUserId) return n;
      return { ...n, isRead: true };
    });
    set({ notifications: updatedNotifications });
    saveToStorage('notifications', updatedNotifications);
  },

  getUnreadCount: () => {
    const { notifications, currentUserId, notificationSettings } = get();
    return notifications.filter(n => {
      if (n.userId !== currentUserId || n.isRead) return false;
      if (n.type === 'deadline' && n.subtype) {
        const key = `deadline-${n.subtype}` as keyof NotificationSettings;
        return notificationSettings[key];
      }
      return notificationSettings[n.type];
    }).length;
  },

  updateNotificationSettings: (settings) => {
    set({ notificationSettings: settings });
    saveToStorage('notificationSettings', settings);
  },

  shouldNotify: (type, subtype) => {
    const { notificationSettings } = get();
    if (type === 'deadline' && subtype) {
      const key = `deadline-${subtype}` as keyof NotificationSettings;
      return notificationSettings[key];
    }
    return notificationSettings[type];
  },

  updateCurrentUserFocus: (focus) => {
    const { currentUserId, users } = get();
    const updatedUsers = users.map(u => {
      if (u.id !== currentUserId) return u;
      return { ...u, currentFocus: focus };
    });
    set({ users: updatedUsers });
    saveToStorage('users', updatedUsers);
  },
}));
