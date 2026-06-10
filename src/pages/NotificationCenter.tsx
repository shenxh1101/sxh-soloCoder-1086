import React, { useState } from 'react';
import { NotificationItem } from '../components/NotificationItem';
import { useStore } from '../store/useStore';
import {
  Bell, CheckCheck, Filter, Search, AtSign, MessageSquare, FileCheck2,
  Clock, AlertTriangle, Calendar, Sunrise, AlertCircle, ChevronRight
} from 'lucide-react';
import { cn } from '../lib/utils';
import type { NotificationType, DeadlineSubtype, NotificationSettings } from '../shared/types';

type FilterType = 'all' | NotificationType;
type DeadlineFilter = 'all' | DeadlineSubtype;

const typeConfig: Record<FilterType, { label: string; icon: typeof AtSign }> = {
  all: { label: '全部', icon: Bell },
  mention: { label: '@提及', icon: AtSign },
  'topic-update': { label: '议题更新', icon: MessageSquare },
  decision: { label: '决策通知', icon: FileCheck2 },
  deadline: { label: '截止提醒', icon: Clock },
  stagnant: { label: '停滞提醒', icon: AlertTriangle },
};

const subtypeConfig: Record<DeadlineFilter, { label: string; icon: typeof Sunrise; color: string; bg: string }> = {
  all: { label: '全部', icon: Clock, color: 'text-neutral-500', bg: 'bg-neutral-100' },
  advance: { label: '提前提醒', icon: Calendar, color: 'text-blue-500', bg: 'bg-blue-50' },
  today: { label: '当天提醒', icon: Sunrise, color: 'text-orange-500', bg: 'bg-orange-50' },
  overdue: { label: '逾期提醒', icon: AlertCircle, color: 'text-red-500', bg: 'bg-red-50' },
};

const NotificationCenter: React.FC = () => {
  const [typeFilter, setTypeFilter] = useState<FilterType>('all');
  const [deadlineFilter, setDeadlineFilter] = useState<DeadlineFilter>('all');
  const [readFilter, setReadFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const currentUserId = useStore(state => state.currentUserId);
  const notifications = useStore(state => state.notifications);
  const notificationSettings = useStore(state => state.notificationSettings);
  const markAllNotificationsRead = useStore(state => state.markAllNotificationsRead);
  const updateNotificationSettings = useStore(state => state.updateNotificationSettings);

  const myNotifications = notifications
    .filter(n => n.userId === currentUserId)
    .filter(n => {
      if (n.type === 'deadline' && n.subtype) {
        const key = `deadline-${n.subtype}` as keyof NotificationSettings;
        return notificationSettings[key];
      }
      return notificationSettings[n.type];
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const filteredNotifications = myNotifications
    .filter(n => typeFilter === 'all' || n.type === typeFilter)
    .filter(n => {
      if (typeFilter !== 'deadline' && n.type !== 'deadline') return true;
      if (typeFilter === 'deadline' || n.type === 'deadline') {
        return deadlineFilter === 'all' || n.subtype === deadlineFilter;
      }
      return true;
    })
    .filter(n =>
      readFilter === 'all' ? true :
      readFilter === 'unread' ? !n.isRead : n.isRead
    )
    .filter(n =>
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.content.toLowerCase().includes(searchQuery.toLowerCase())
    );

  const unreadCount = myNotifications.filter(n => !n.isRead).length;
  const typeCounts = myNotifications.reduce((acc, n) => {
    acc[n.type] = (acc[n.type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const deadlineSubtypeCounts = myNotifications
    .filter(n => n.type === 'deadline')
    .reduce((acc, n) => {
      const sub = n.subtype || 'overdue';
      acc[sub] = (acc[sub] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

  const deadlineSubtypeUnreadCounts = myNotifications
    .filter(n => n.type === 'deadline' && !n.isRead)
    .reduce((acc, n) => {
      const sub = n.subtype || 'overdue';
      acc[sub] = (acc[sub] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

  const today = new Date().toLocaleDateString('zh-CN');
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toLocaleDateString('zh-CN');

  const groupedNotifications = filteredNotifications.reduce((acc, n) => {
    const date = new Date(n.createdAt).toLocaleDateString('zh-CN');
    let group = date;
    if (date === today) group = '今天';
    else if (date === yesterday) group = '昨天';
    if (!acc[group]) acc[group] = [];
    acc[group].push(n);
    return acc;
  }, {} as Record<string, typeof myNotifications>);

  const handleToggleSetting = (key: keyof NotificationSettings) => {
    const updated = { ...notificationSettings, [key]: !notificationSettings[key] };
    updateNotificationSettings(updated);
  };

  const allDeadlineEnabled =
    notificationSettings['deadline-advance'] &&
    notificationSettings['deadline-today'] &&
    notificationSettings['deadline-overdue'];

  const handleToggleAllDeadline = () => {
    const newValue = !allDeadlineEnabled;
    const updated = {
      ...notificationSettings,
      'deadline-advance': newValue,
      'deadline-today': newValue,
      'deadline-overdue': newValue,
    };
    updateNotificationSettings(updated);
  };

  const handleDeadlineCardClick = (subtype: DeadlineSubtype) => {
    const settingKey = `deadline-${subtype}` as keyof NotificationSettings;
    if (!notificationSettings[settingKey]) return;
    setTypeFilter('deadline');
    setDeadlineFilter(subtype);
  };

  const deadlineSubtypes: DeadlineSubtype[] = ['advance', 'today', 'overdue'];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between animate-fadeIn">
        <div>
          <h1 className="text-3xl font-serif font-bold text-deep-navy mb-2">通知中心</h1>
          <p className="text-neutral-500">
            {unreadCount > 0
              ? `你有 ${unreadCount} 条未读通知`
              : '所有通知已阅读'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-neutral-200 text-neutral-700 rounded-lg font-medium hover:bg-neutral-50 transition-all"
          >
            <CheckCheck className="w-4 h-4" />
            全部已读
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-4 animate-fadeIn" style={{ animationDelay: '30ms' }}>
        {deadlineSubtypes.map(subtype => {
          const config = subtypeConfig[subtype];
          const Icon = config.icon;
          const settingKey = `deadline-${subtype}` as keyof NotificationSettings;
          const isEnabled = notificationSettings[settingKey];
          const count = deadlineSubtypeCounts[subtype] || 0;
          const unreadSubCount = deadlineSubtypeUnreadCounts[subtype] || 0;
          return (
            <button
              key={subtype}
              onClick={() => handleDeadlineCardClick(subtype)}
              disabled={!isEnabled}
              className={cn(
                'relative text-left p-4 rounded-xl border shadow-sm transition-all',
                isEnabled
                  ? 'bg-white border-neutral-200 hover:shadow-md hover:border-neutral-300 cursor-pointer'
                  : 'bg-neutral-50 border-neutral-100 opacity-50 cursor-not-allowed',
                typeFilter === 'deadline' && deadlineFilter === subtype && isEnabled && 'ring-2 ring-primary/50 border-primary'
              )}
            >
              <div className="flex items-center justify-between mb-3">
                <div className={cn('p-2 rounded-lg', config.bg)}>
                  <Icon className={cn('w-5 h-5', config.color)} />
                </div>
                {unreadSubCount > 0 && isEnabled && (
                  <span className="px-2 py-0.5 text-xs font-medium bg-primary text-white rounded-full">
                    {unreadSubCount} 未读
                  </span>
                )}
              </div>
              <p className={cn('text-sm font-medium', isEnabled ? 'text-neutral-800' : 'text-neutral-400')}>
                {config.label}
              </p>
              <p className={cn('text-2xl font-bold mt-1', isEnabled ? config.color : 'text-neutral-300')}>
                {isEnabled ? count : '—'}
              </p>
              {isEnabled && count > 0 && (
                <ChevronRight className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-300" />
              )}
              {!isEnabled && (
                <p className="text-xs text-neutral-400 mt-1">已关闭</p>
              )}
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-xl border border-neutral-200 shadow-sm overflow-hidden animate-fadeIn" style={{ animationDelay: '50ms' }}>
        <div className="p-4 border-b border-neutral-100 bg-neutral-50">
          <div className="flex items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
              <input
                type="text"
                placeholder="搜索通知..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-white"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-neutral-400" />
              <div className="flex gap-1">
                {(['all', 'unread', 'read'] as const).map(filter => (
                  <button
                    key={filter}
                    onClick={() => setReadFilter(filter)}
                    className={cn(
                      'px-3 py-1.5 text-sm rounded-lg border transition-all',
                      readFilter === filter
                        ? 'bg-primary text-white border-primary'
                        : 'border-neutral-200 text-neutral-600 hover:border-primary/50'
                    )}
                  >
                    {filter === 'all' ? '全部' : filter === 'unread' ? '未读' : '已读'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col border-b border-neutral-100">
          <div className="flex overflow-x-auto border-b border-neutral-100">
            {Object.entries(typeConfig).map(([key, config]) => {
              const Icon = config.icon;
              const isDisabled = key !== 'all' && !notificationSettings[key as keyof NotificationSettings];
              const count = key === 'all' ? myNotifications.length : (typeCounts[key] || 0);
              return (
                <button
                  key={key}
                  onClick={() => {
                    setTypeFilter(key as FilterType);
                    if (key === 'deadline') setDeadlineFilter('all');
                  }}
                  className={cn(
                    'flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap',
                    isDisabled && 'opacity-40',
                    typeFilter === key
                      ? 'border-primary text-primary'
                      : 'border-transparent text-neutral-500 hover:text-neutral-700 hover:bg-neutral-50'
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {config.label}
                  <span className={cn(
                    'px-1.5 py-0.5 text-xs rounded-full',
                    typeFilter === key ? 'bg-primary/10 text-primary' : 'bg-neutral-100 text-neutral-500'
                  )}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {typeFilter === 'deadline' && (
            <div className="flex overflow-x-auto px-5 py-2 bg-neutral-50/50">
              {Object.entries(subtypeConfig).map(([key, config]) => {
                const Icon = config.icon;
                const settingKey = `deadline-${key}` as keyof NotificationSettings;
                const isDisabled = key !== 'all' && !notificationSettings[settingKey];
                return (
                  <button
                    key={key}
                    onClick={() => setDeadlineFilter(key as DeadlineFilter)}
                    className={cn(
                      'flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg mr-2 transition-colors whitespace-nowrap',
                      isDisabled && 'opacity-40',
                      deadlineFilter === key
                        ? 'bg-primary text-white'
                        : 'bg-white text-neutral-600 hover:bg-neutral-100 border border-neutral-200'
                    )}
                  >
                    <Icon className={cn('w-3.5 h-3.5', deadlineFilter !== key && config.color)} />
                    {config.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="max-h-[500px] overflow-y-auto">
          {Object.entries(groupedNotifications).length > 0 ? (
            Object.entries(groupedNotifications).map(([group, groupNotifs], groupIdx) => (
              <div key={group}>
                <div className="sticky top-0 bg-white/95 backdrop-blur-sm px-4 py-2 border-b border-neutral-100">
                  <h3 className="text-xs font-medium text-neutral-500 uppercase tracking-wide">
                    {group}
                  </h3>
                </div>
                {groupNotifs.map((notification, idx) => (
                  <NotificationItem
                    key={notification.id}
                    notification={notification}
                    delay={150 + groupIdx * 100 + idx * 30}
                  />
                ))}
              </div>
            ))
          ) : (
            <div className="text-center py-16 text-neutral-400">
              <Bell className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="text-lg">暂无通知</p>
              <p className="text-sm mt-1">有新动态时会在这里显示</p>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 animate-fadeIn" style={{ animationDelay: '100ms' }}>
        <div className="bg-white rounded-xl border border-neutral-200 p-5 shadow-sm">
          <h3 className="font-semibold text-neutral-900 mb-3">通知设置</h3>
          <div className="space-y-3">
            {Object.entries(typeConfig).filter(([k]) => k !== 'all' && k !== 'deadline').map(([key, config]) => {
              const Icon = config.icon;
              const settingKey = key as keyof NotificationSettings;
              const isEnabled = notificationSettings[settingKey];
              return (
                <label key={key} className="flex items-center justify-between p-3 rounded-lg hover:bg-neutral-50 transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className={cn('p-2 rounded-lg', isEnabled ? 'bg-primary/10' : 'bg-neutral-100')}>
                      <Icon className={cn('w-4 h-4', isEnabled ? 'text-primary' : 'text-neutral-400')} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-neutral-800">{config.label}</p>
                      <p className="text-xs text-neutral-500">{isEnabled ? '已开启' : '已关闭'}</p>
                    </div>
                  </div>
                  <div className={cn(
                    'relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer',
                    isEnabled ? 'bg-primary' : 'bg-neutral-300'
                  )}
                    onClick={() => handleToggleSetting(settingKey)}
                  >
                    <span className={cn(
                      'inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm',
                      isEnabled ? 'translate-x-6' : 'translate-x-1'
                    )} />
                  </div>
                </label>
              );
            })}

            <div className="border-t border-neutral-100 pt-3 mt-3">
              <div className="flex items-center justify-between p-3 rounded-lg hover:bg-neutral-50 transition-colors cursor-pointer"
                onClick={handleToggleAllDeadline}>
                <div className="flex items-center gap-3">
                  <div className={cn('p-2 rounded-lg', allDeadlineEnabled ? 'bg-primary/10' : 'bg-neutral-100')}>
                    <Clock className={cn('w-4 h-4', allDeadlineEnabled ? 'text-primary' : 'text-neutral-400')} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-neutral-800">截止提醒</p>
                    <p className="text-xs text-neutral-500">{allDeadlineEnabled ? '全部已开启' : '部分或全部已关闭'}</p>
                  </div>
                </div>
                <div className={cn(
                  'relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer',
                  allDeadlineEnabled ? 'bg-primary' : 'bg-neutral-300'
                )}>
                  <span className={cn(
                    'inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm',
                    allDeadlineEnabled ? 'translate-x-6' : 'translate-x-1'
                  )} />
                </div>
              </div>

              <div className="pl-4 space-y-2 mt-1">
                {Object.entries(subtypeConfig).filter(([k]) => k !== 'all').map(([key, config]) => {
                  const Icon = config.icon;
                  const settingKey = `deadline-${key}` as keyof NotificationSettings;
                  const isEnabled = notificationSettings[settingKey];
                  const subCount = deadlineSubtypeCounts[key] || 0;
                  return (
                    <label key={key} className="flex items-center justify-between p-2 rounded-lg hover:bg-neutral-50 transition-colors cursor-pointer">
                      <div className="flex items-center gap-2">
                        <Icon className={cn('w-4 h-4', config.color)} />
                        <span className="text-sm text-neutral-700">{config.label}</span>
                        {isEnabled && subCount > 0 && (
                          <span className="text-xs text-neutral-400">({subCount})</span>
                        )}
                      </div>
                      <div className={cn(
                        'relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer',
                        isEnabled ? 'bg-primary' : 'bg-neutral-300'
                      )}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleSetting(settingKey);
                        }}
                      >
                        <span className={cn(
                          'inline-block h-3 w-3 transform rounded-full bg-white transition-transform shadow-sm',
                          isEnabled ? 'translate-x-5' : 'translate-x-1'
                        )} />
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-neutral-200 p-5 shadow-sm">
          <h3 className="font-semibold text-neutral-900 mb-3">通知统计</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-neutral-600">本周总通知</span>
              <span className="text-lg font-semibold text-deep-navy">{myNotifications.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-neutral-600">未读通知</span>
              <span className="text-lg font-semibold text-primary">{unreadCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-neutral-600">已读通知</span>
              <span className="text-lg font-semibold text-sage">{myNotifications.length - unreadCount}</span>
            </div>
            <div className="pt-4 mt-4 border-t border-neutral-100">
              <div className="h-3 bg-neutral-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary to-warm-orange rounded-full transition-all duration-500"
                  style={{ width: `${myNotifications.length > 0 ? ((myNotifications.length - unreadCount) / myNotifications.length) * 100 : 0}%` }}
                />
              </div>
              <p className="text-xs text-neutral-500 mt-2 text-right">
                阅读率: {myNotifications.length > 0 ? Math.round(((myNotifications.length - unreadCount) / myNotifications.length) * 100) : 0}%
              </p>
            </div>
            <div className="pt-4 mt-2 border-t border-neutral-100">
              <p className="text-xs text-neutral-500 mb-3">截止提醒分布</p>
              <div className="space-y-2">
                {deadlineSubtypes.map(subtype => {
                  const config = subtypeConfig[subtype];
                  const Icon = config.icon;
                  const isEnabled = notificationSettings[`deadline-${subtype}` as keyof NotificationSettings];
                  const count = deadlineSubtypeCounts[subtype] || 0;
                  const unreadSubCount = deadlineSubtypeUnreadCounts[subtype] || 0;
                  return (
                    <div key={subtype} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Icon className={cn('w-4 h-4', isEnabled ? config.color : 'text-neutral-300')} />
                        <span className={cn('text-sm', isEnabled ? 'text-neutral-700' : 'text-neutral-400')}>
                          {config.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {unreadSubCount > 0 && isEnabled && (
                          <span className="text-xs text-primary font-medium">{unreadSubCount} 未读</span>
                        )}
                        <span className={cn(
                          'text-sm font-medium',
                          isEnabled ? 'text-neutral-800' : 'text-neutral-300 line-through'
                        )}>
                          {isEnabled ? count : '已关闭'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="pt-4 mt-2 border-t border-neutral-100">
              <p className="text-xs text-neutral-500 mb-2">关闭的提醒类型不再显示通知</p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(notificationSettings).map(([key, enabled]) => {
                  if (enabled) return null;
                  const typeKey = key.startsWith('deadline-') ? 'deadline' : key;
                  const config = typeConfig[typeKey as FilterType];
                  if (!config) return null;
                  const subtype = key.startsWith('deadline-')
                    ? subtypeConfig[key.replace('deadline-', '') as DeadlineSubtype]?.label
                    : '';
                  return (
                    <span key={key} className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-neutral-100 text-neutral-500 rounded-full line-through">
                      {config.label}{subtype ? `(${subtype})` : ''}
                    </span>
                  );
                })}
                {Object.values(notificationSettings).every(v => v) && (
                  <span className="text-xs text-neutral-400">所有提醒类型均已开启</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotificationCenter;
