import React, { useState } from 'react';
import { NotificationItem } from '../components/NotificationItem';
import { useStore } from '../store/useStore';
import { Bell, CheckCheck, Filter, Search, AtSign, MessageSquare, FileCheck2, Clock, AlertTriangle } from 'lucide-react';
import { cn } from '../lib/utils';
import type { NotificationType } from '../shared/types';

type FilterType = 'all' | NotificationType;

const typeConfig: Record<FilterType, { label: string; icon: typeof AtSign }> = {
  all: { label: '全部', icon: Bell },
  mention: { label: '@提及', icon: AtSign },
  'topic-update': { label: '议题更新', icon: MessageSquare },
  decision: { label: '决策通知', icon: FileCheck2 },
  deadline: { label: '截止提醒', icon: Clock },
  stagnant: { label: '停滞提醒', icon: AlertTriangle },
};

const NotificationCenter: React.FC = () => {
  const [typeFilter, setTypeFilter] = useState<FilterType>('all');
  const [readFilter, setReadFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const currentUserId = useStore(state => state.currentUserId);
  const notifications = useStore(state => state.notifications);
  const markAllNotificationsRead = useStore(state => state.markAllNotificationsRead);

  const myNotifications = notifications
    .filter(n => n.userId === currentUserId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const filteredNotifications = myNotifications
    .filter(n => typeFilter === 'all' || n.type === typeFilter)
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

        <div className="flex border-b border-neutral-100 overflow-x-auto">
          {Object.entries(typeConfig).map(([key, config]) => {
            const Icon = config.icon;
            const count = key === 'all' ? myNotifications.length : (typeCounts[key] || 0);
            return (
              <button
                key={key}
                onClick={() => setTypeFilter(key as FilterType)}
                className={cn(
                  'flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap',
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

        <div className="max-h-[600px] overflow-y-auto">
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
            {Object.entries(typeConfig).filter(([k]) => k !== 'all').map(([key, config]) => {
              const Icon = config.icon;
              return (
                <label key={key} className="flex items-center justify-between p-3 rounded-lg hover:bg-neutral-50 transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-neutral-100 rounded-lg">
                      <Icon className="w-4 h-4 text-neutral-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-neutral-800">{config.label}</p>
                      <p className="text-xs text-neutral-500">接收此类通知</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    defaultChecked
                    className="w-5 h-5 rounded border-neutral-300 text-primary focus:ring-primary/20"
                  />
                </label>
              );
            })}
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
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotificationCenter;
