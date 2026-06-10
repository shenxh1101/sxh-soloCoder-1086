export const formatDate = (dateStr: string): string => {
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

export const formatRelativeTime = (dateStr: string): string => {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return '刚刚';
  if (diffMins < 60) return `${diffMins} 分钟前`;
  if (diffHours < 24) return `${diffHours} 小时前`;
  if (diffDays < 7) return `${diffDays} 天前`;
  
  return formatDate(dateStr);
};

export const formatDeadline = (deadlineStr: string): { text: string; isUrgent: boolean; isOverdue: boolean } => {
  const deadline = new Date(deadlineStr);
  const now = new Date();
  const diffMs = deadline.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { text: `已逾期 ${Math.abs(diffDays)} 天`, isUrgent: true, isOverdue: true };
  }
  if (diffDays === 0) {
    return { text: '今天截止', isUrgent: true, isOverdue: false };
  }
  if (diffDays === 1) {
    return { text: '明天截止', isUrgent: true, isOverdue: false };
  }
  if (diffDays <= 3) {
    return { text: `还剩 ${diffDays} 天`, isUrgent: true, isOverdue: false };
  }
  return { text: `${diffDays} 天后截止`, isUrgent: false, isOverdue: false };
};

export const getDaysStagnant = (lastActivityAt: string): number => {
  const lastActivity = new Date(lastActivityAt);
  const now = new Date();
  const diffMs = now.getTime() - lastActivity.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
};

export const generateId = (): string => {
  return Math.random().toString(36).substring(2, 11);
};

export const getWeekRange = (): { start: Date; end: Date } => {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const start = new Date(now);
  start.setDate(now.getDate() - dayOfWeek);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return { start, end };
};
