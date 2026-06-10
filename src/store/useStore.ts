import { create } from 'zustand';
import type { User, Post, Topic, Decision, Notification, Comment, NotificationSettings } from '../shared/types';
import { mockUsers, mockPosts, mockTopics, mockDecisions, mockNotifications, mockComments } from '../utils/mockData';
import { loadFromStorage, saveToStorage, getCurrentUserId } from '../utils/storage';
import { generateId, getDaysStagnant } from '../utils/dateUtils';

const defaultNotificationSettings: NotificationSettings = {
  mention: true,
  'topic-update': true,
  decision: true,
  deadline: true,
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

  getCurrentUser: () => User | undefined;
  getUserById: (id: string) => User | undefined;

  addPost: (content: string, project: string, priority: Post['priority']) => void;

  addTopic: (title: string, description: string, project: string, options: string[]) => void;
  voteTopic: (topicId: string, optionIndex: number, comment: string) => void;
  addComment: (topicId: string, content: string) => void;
  resolveTopic: (topicId: string, conclusion: string, ownerId: string, deadline: string, reminderTime: string) => void;
  checkStagnantTopics: () => void;

  toggleFavorite: (decisionId: string) => void;
  updateDecisionStatus: (decisionId: string, status: Decision['status']) => void;
  checkDeadlineReminders: () => void;

  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  getUnreadCount: () => number;
  updateNotificationSettings: (settings: NotificationSettings) => void;
  shouldNotify: (type: Notification['type'], userId: string) => boolean;

  updateCurrentUserFocus: (focus: string) => void;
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

  getCurrentUser: () => {
    const { currentUserId, users } = get();
    return users.find(u => u.id === currentUserId);
  },

  getUserById: (id) => {
    return get().users.find(u => u.id === id);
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

  checkDeadlineReminders: () => {
    const { decisions, notifications, users, notificationSettings } = get();
    const now = new Date();
    const nowIso = now.toISOString();

    const newNotifications: Notification[] = [];
    const updatedDecisions = decisions.map(d => {
      if (d.status === 'completed') return d;

      const deadline = new Date(d.deadline);
      const reminderTime = d.reminderTime ? new Date(d.reminderTime) : null;
      const diffDays = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

      let newStatus = d.status;
      if (diffDays < 0 && d.status !== 'overdue') {
        newStatus = 'overdue';
      }

      const reminderTriggered = reminderTime
        ? now >= reminderTime && !d.reminderTime.startsWith('1970')
        : diffDays <= 3 && diffDays >= 0;

      const alreadyNotified = notifications.some(
        n => n.relatedId === d.id && n.type === 'deadline' &&
          new Date(n.createdAt).toDateString() === now.toDateString()
      );

      if (reminderTriggered && !alreadyNotified && notificationSettings.deadline) {
        const owner = users.find(u => u.id === d.ownerId);
        if (diffDays < 0) {
          newNotifications.push({
            id: `notif_${generateId()}`,
            userId: d.ownerId,
            type: 'deadline',
            title: '决策已逾期',
            content: `"${d.title}" 已逾期 ${Math.abs(diffDays)} 天，负责人：${owner?.name}，请尽快处理。`,
            relatedId: d.id,
            isRead: false,
            createdAt: nowIso,
          });
        } else if (diffDays === 0) {
          newNotifications.push({
            id: `notif_${generateId()}`,
            userId: d.ownerId,
            type: 'deadline',
            title: '决策今天截止',
            content: `"${d.title}" 今天截止，负责人：${owner?.name}，请确认进度。`,
            relatedId: d.id,
            isRead: false,
            createdAt: nowIso,
          });
        } else {
          newNotifications.push({
            id: `notif_${generateId()}`,
            userId: d.ownerId,
            type: 'deadline',
            title: '决策截止日期临近',
            content: `"${d.title}" 还剩 ${diffDays} 天截止，负责人：${owner?.name}，请关注进度。`,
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
    const { notifications, currentUserId } = get();
    const updatedNotifications = notifications.map(n => {
      if (n.userId !== currentUserId) return n;
      return { ...n, isRead: true };
    });
    set({ notifications: updatedNotifications });
    saveToStorage('notifications', updatedNotifications);
  },

  getUnreadCount: () => {
    const { notifications, currentUserId, notificationSettings } = get();
    return notifications.filter(n =>
      n.userId === currentUserId && !n.isRead && notificationSettings[n.type]
    ).length;
  },

  updateNotificationSettings: (settings) => {
    set({ notificationSettings: settings });
    saveToStorage('notificationSettings', settings);
  },

  shouldNotify: (type, userId) => {
    const { notificationSettings } = get();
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
