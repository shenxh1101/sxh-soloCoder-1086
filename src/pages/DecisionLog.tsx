import React, { useState } from 'react';
import { DecisionCard } from '../components/DecisionCard';
import { TagBadge } from '../components/TagBadge';
import { useStore } from '../store/useStore';
import { generateWeeklyReport } from '../utils/reportUtils';
import { projects } from '../utils/mockData';
import { Star, Filter, FileText, Download, Search, Calendar } from 'lucide-react';
import { cn } from '../lib/utils';
import type { Decision } from '../shared/types';

type StatusFilter = 'all' | Decision['status'];
type ViewMode = 'list' | 'timeline';

const statusLabels: Record<StatusFilter, string> = {
  all: '全部',
  pending: '待开始',
  'in-progress': '进行中',
  completed: '已完成',
  overdue: '已逾期',
};

const DecisionLog: React.FC = () => {
  const [projectFilter, setProjectFilter] = useState('全部');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [showFavorites, setShowFavorites] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showReport, setShowReport] = useState(false);

  const decisions = useStore(state => state.decisions);
  const users = useStore(state => state.users);
  const topics = useStore(state => state.topics);
  const posts = useStore(state => state.posts);

  const weeklyReport = generateWeeklyReport(
    decisions,
    posts,
    topics.filter(t => {
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      return new Date(t.createdAt) >= weekAgo;
    }).length,
    topics.filter(t => {
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      return t.status === 'resolved' && new Date(t.lastActivityAt) >= weekAgo;
    }).length
  );

  const filteredDecisions = decisions
    .filter(d => projectFilter === '全部' || d.project === projectFilter)
    .filter(d => statusFilter === 'all' || d.status === statusFilter)
    .filter(d => !showFavorites || d.isFavorite)
    .filter(d => 
      d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.conclusion.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const stats = {
    total: decisions.length,
    completed: decisions.filter(d => d.status === 'completed').length,
    inProgress: decisions.filter(d => d.status === 'in-progress').length,
    overdue: decisions.filter(d => d.status === 'overdue').length,
    favorites: decisions.filter(d => d.isFavorite).length,
  };

  const groupedByProject = filteredDecisions.reduce((acc, decision) => {
    if (!acc[decision.project]) acc[decision.project] = [];
    acc[decision.project].push(decision);
    return acc;
  }, {} as Record<string, Decision[]>);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between animate-fadeIn">
        <div>
          <h1 className="text-3xl font-serif font-bold text-deep-navy mb-2">决策记录</h1>
          <p className="text-neutral-500">沉淀决策，追踪执行，形成组织记忆</p>
        </div>
        <button
          onClick={() => setShowReport(!showReport)}
          className={cn(
            'inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium transition-all shadow-sm hover:shadow-md',
            showReport
              ? 'bg-primary text-white'
              : 'bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-50'
          )}
        >
          <FileText className="w-4 h-4" />
          生成周报
        </button>
      </div>

      {showReport && (
        <div className="bg-white rounded-xl border border-neutral-200 p-6 shadow-lg animate-fadeIn" style={{ animationDelay: '50ms' }}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-semibold text-deep-navy">本周工作周报</h2>
              <p className="text-sm text-neutral-500">
                {new Date(weeklyReport.weekStart).toLocaleDateString('zh-CN')} - {new Date(weeklyReport.weekEnd).toLocaleDateString('zh-CN')}
              </p>
            </div>
            <button
              onClick={() => {
                const blob = new Blob([weeklyReport.summary], { type: 'text/markdown' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `周报_${new Date().toLocaleDateString('zh-CN')}.md`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
            >
              <Download className="w-4 h-4" />
              导出
            </button>
          </div>
          <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="bg-neutral-50 rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-deep-navy">{weeklyReport.posts.length}</p>
              <p className="text-sm text-neutral-500">发布动态</p>
            </div>
            <div className="bg-neutral-50 rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-deep-navy">{weeklyReport.decisions.length}</p>
              <p className="text-sm text-neutral-500">形成决策</p>
            </div>
            <div className="bg-neutral-50 rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-sage">{weeklyReport.topicsResolved}</p>
              <p className="text-sm text-neutral-500">已决议题</p>
            </div>
            <div className="bg-neutral-50 rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-primary">{weeklyReport.topicsCreated}</p>
              <p className="text-sm text-neutral-500">新提议题</p>
            </div>
          </div>
          <div className="bg-neutral-50 rounded-lg p-4 whitespace-pre-wrap text-sm text-neutral-700 leading-relaxed max-h-64 overflow-y-auto">
            {weeklyReport.summary}
          </div>
        </div>
      )}

      <div className="grid grid-cols-5 gap-4 animate-fadeIn" style={{ animationDelay: '80ms' }}>
        <div className="bg-white rounded-xl border border-neutral-200 p-4 shadow-sm">
          <p className="text-3xl font-bold text-deep-navy">{stats.total}</p>
          <p className="text-sm text-neutral-500 mt-1">总决策数</p>
        </div>
        <div className="bg-white rounded-xl border border-neutral-200 p-4 shadow-sm">
          <p className="text-3xl font-bold text-primary">{stats.inProgress}</p>
          <p className="text-sm text-neutral-500 mt-1">进行中</p>
        </div>
        <div className="bg-white rounded-xl border border-neutral-200 p-4 shadow-sm">
          <p className="text-3xl font-bold text-sage">{stats.completed}</p>
          <p className="text-sm text-neutral-500 mt-1">已完成</p>
        </div>
        <div className="bg-white rounded-xl border border-neutral-200 p-4 shadow-sm">
          <p className="text-3xl font-bold text-red-500">{stats.overdue}</p>
          <p className="text-sm text-neutral-500 mt-1">已逾期</p>
        </div>
        <div className="bg-white rounded-xl border border-neutral-200 p-4 shadow-sm">
          <p className="text-3xl font-bold text-yellow-500">{stats.favorites}</p>
          <p className="text-sm text-neutral-500 mt-1">已收藏</p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 animate-fadeIn" style={{ animationDelay: '100ms' }}>
        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input
              type="text"
              placeholder="搜索决策..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>
          <div className="flex gap-1 bg-neutral-100 rounded-lg p-1">
            <button
              onClick={() => setViewMode('list')}
              className={cn(
                'px-3 py-1.5 text-sm rounded-md transition-colors',
                viewMode === 'list' ? 'bg-white text-primary shadow-sm' : 'text-neutral-500 hover:text-neutral-700'
              )}
            >
              列表
            </button>
            <button
              onClick={() => setViewMode('timeline')}
              className={cn(
                'px-3 py-1.5 text-sm rounded-md transition-colors',
                viewMode === 'timeline' ? 'bg-white text-primary shadow-sm' : 'text-neutral-500 hover:text-neutral-700'
              )}
            >
              时间线
            </button>
          </div>
          <button
            onClick={() => setShowFavorites(!showFavorites)}
            className={cn(
              'inline-flex items-center gap-2 px-3 py-2 border rounded-lg text-sm font-medium transition-colors',
              showFavorites
                ? 'bg-yellow-50 border-yellow-200 text-yellow-600'
                : 'border-neutral-200 text-neutral-600 hover:bg-neutral-50'
            )}
          >
            <Star className={cn('w-4 h-4', showFavorites && 'fill-current')} />
            收藏
          </button>
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-neutral-400" />
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-white"
          >
            {projects.map(project => (
              <option key={project} value={project}>{project}</option>
            ))}
          </select>
          <div className="flex gap-1">
            {Object.entries(statusLabels).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setStatusFilter(key as StatusFilter)}
                className={cn(
                  'px-3 py-1.5 text-sm rounded-lg border transition-all',
                  statusFilter === key
                    ? 'bg-primary text-white border-primary'
                    : 'border-neutral-200 text-neutral-600 hover:border-primary/50'
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {viewMode === 'timeline' ? (
        <div className="space-y-8">
          {Object.entries(groupedByProject).map(([project, projectDecisions], groupIdx) => (
            <div key={project} className="relative pl-8">
              <div className="absolute left-3 top-2 w-3 h-3 rounded-full bg-primary" />
              <div className="absolute left-[17px] top-5 bottom-0 w-px bg-neutral-200" />
              <div className="flex items-center gap-3 mb-4">
                <TagBadge type="project" value={project} className="text-sm px-3 py-1" />
                <span className="text-sm text-neutral-500">共 {projectDecisions.length} 项决策</span>
              </div>
              <div className="space-y-4">
                {projectDecisions.map((decision, idx) => (
                  <DecisionCard
                    key={decision.id}
                    decision={decision}
                    owner={users.find(u => u.id === decision.ownerId)}
                    delay={150 + groupIdx * 100 + idx * 50}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredDecisions.map((decision, idx) => (
            <DecisionCard
              key={decision.id}
              decision={decision}
              owner={users.find(u => u.id === decision.ownerId)}
              delay={150 + idx * 50}
            />
          ))}
        </div>
      )}

      {filteredDecisions.length === 0 && (
        <div className="text-center py-12 text-neutral-400">
          <Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p className="text-lg">暂无决策记录</p>
          <p className="text-sm mt-1">在议题板形成决议后会自动记录在这里</p>
        </div>
      )}
    </div>
  );
};

export default DecisionLog;
