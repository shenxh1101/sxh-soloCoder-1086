import React, { useState } from 'react';
import { DecisionCard } from '../components/DecisionCard';
import { ProjectTimeline } from '../components/ProjectTimeline';
import { TagBadge } from '../components/TagBadge';
import { useStore } from '../store/useStore';
import { generateWeeklyReport, buildExportMarkdown } from '../utils/reportUtils';
import { projects } from '../utils/mockData';
import {
  Star, Filter, FileText, Download, Search, Calendar, MessageCircle,
  Clock, AlertTriangle, List, GitBranch, CheckSquare, Square
} from 'lucide-react';
import { cn } from '../lib/utils';
import type { Decision, Topic, Post } from '../shared/types';
import { formatRelativeTime } from '../utils/dateUtils';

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
  const [selectedProjects, setSelectedProjects] = useState<string[]>(projects.filter(p => p !== '全部'));

  const decisions = useStore(state => state.decisions);
  const users = useStore(state => state.users);
  const topics = useStore(state => state.topics);
  const posts = useStore(state => state.posts);
  const getProjectTimeline = useStore(state => state.getProjectTimeline);

  const projectNames = projects.filter(p => p !== '全部');

  const weeklyReport = generateWeeklyReport(
    decisions,
    posts,
    topics,
    topics.filter(t => {
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      return new Date(t.createdAt) >= weekAgo;
    }).length,
    topics.filter(t => {
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      return t.status === 'resolved' && new Date(t.lastActivityAt) >= weekAgo;
    }).length,
    selectedProjects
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

  const projectTopics = projectFilter !== '全部'
    ? topics.filter(t => t.project === projectFilter)
    : [];

  const projectPosts = projectFilter !== '全部'
    ? posts.filter(p => p.project === projectFilter)
    : [];

  const projectTimeline = projectFilter !== '全部'
    ? getProjectTimeline(projectFilter)
    : [];

  const handleExportReport = () => {
    const content = buildExportMarkdown(weeklyReport, users);
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `周报_${new Date().toLocaleDateString('zh-CN')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleProject = (project: string) => {
    setSelectedProjects(prev =>
      prev.includes(project)
        ? prev.filter(p => p !== project)
        : [...prev, project]
    );
  };

  const toggleAllProjects = () => {
    setSelectedProjects(prev =>
      prev.length === projectNames.length ? [] : [...projectNames]
    );
  };

  const allSelected = selectedProjects.length === projectNames.length;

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
            'inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium transition-all',
            showReport
              ? 'bg-primary text-white'
              : 'bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-50'
          )}
        >
          <FileText className="w-4 h-4" />
          {showReport ? '关闭周报' : '生成周报'}
        </button>
      </div>

      <div className="grid grid-cols-5 gap-4 animate-fadeIn" style={{ animationDelay: '30ms' }}>
        <div className="bg-white rounded-xl border border-neutral-200 p-4 shadow-sm">
          <p className="text-sm text-neutral-500 mb-1">总决策</p>
          <p className="text-2xl font-bold text-deep-navy">{stats.total}</p>
        </div>
        <div className="bg-white rounded-xl border border-neutral-200 p-4 shadow-sm">
          <p className="text-sm text-neutral-500 mb-1">进行中</p>
          <p className="text-2xl font-bold text-primary">{stats.inProgress}</p>
        </div>
        <div className="bg-white rounded-xl border border-neutral-200 p-4 shadow-sm">
          <p className="text-sm text-neutral-500 mb-1">已完成</p>
          <p className="text-2xl font-bold text-sage">{stats.completed}</p>
        </div>
        <div className="bg-white rounded-xl border border-neutral-200 p-4 shadow-sm">
          <p className="text-sm text-neutral-500 mb-1">已逾期</p>
          <p className="text-2xl font-bold text-red-500">{stats.overdue}</p>
        </div>
        <div className="bg-white rounded-xl border border-neutral-200 p-4 shadow-sm">
          <p className="text-sm text-neutral-500 mb-1">我的收藏</p>
          <p className="text-2xl font-bold text-warm-orange">{stats.favorites}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-neutral-200 shadow-sm overflow-hidden animate-fadeIn" style={{ animationDelay: '60ms' }}>
        <div className="p-4 border-b border-neutral-100 bg-neutral-50">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
              <input
                type="text"
                placeholder="搜索决策..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-white"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-neutral-400" />
              <select
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                className="px-3 py-2 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-white"
              >
                <option value="全部">全部项目</option>
                {projects.filter(p => p !== '全部').map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                className="px-3 py-2 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-white"
              >
                {Object.entries(statusLabels).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
              <button
                onClick={() => setShowFavorites(!showFavorites)}
                className={cn(
                  'p-2 rounded-lg border transition-all',
                  showFavorites
                    ? 'bg-warm-orange/10 border-warm-orange/30 text-warm-orange'
                    : 'border-neutral-200 text-neutral-500 hover:border-neutral-300'
                )}
              >
                <Star className="w-4 h-4" />
              </button>

              <div className="w-px h-8 bg-neutral-200 mx-1" />

              <div className="flex items-center gap-1 bg-neutral-100 p-0.5 rounded-lg">
                <button
                  onClick={() => setViewMode('list')}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all',
                    viewMode === 'list'
                      ? 'bg-white text-primary shadow-sm'
                      : 'text-neutral-500 hover:text-neutral-700'
                  )}
                >
                  <List className="w-4 h-4" />
                  列表
                </button>
                <button
                  onClick={() => setViewMode('timeline')}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all',
                    viewMode === 'timeline'
                      ? 'bg-white text-primary shadow-sm'
                      : 'text-neutral-500 hover:text-neutral-700'
                  )}
                >
                  <GitBranch className="w-4 h-4" />
                  时间线
                </button>
              </div>
            </div>
          </div>
        </div>

        {projectFilter !== '全部' && viewMode === 'timeline' ? (
          <div className="p-5">
            <div className="mb-4 flex items-center gap-2">
              <GitBranch className="w-5 h-5 text-primary" />
              <h3 className="font-semibold text-lg text-neutral-900">
                {projectFilter} · 项目时间线
              </h3>
              <span className="text-sm text-neutral-500">
                共 {projectTimeline.length} 条事件
              </span>
            </div>
            <ProjectTimeline project={projectFilter} events={projectTimeline} />
          </div>
        ) : (
          <div className="max-h-[700px] overflow-y-auto">
            {Object.entries(groupedByProject).length > 0 ? (
              Object.entries(groupedByProject).map(([project, projectDecisions], groupIdx) => (
                <div key={project}>
                  <div className="sticky top-0 bg-white/95 backdrop-blur-sm px-5 py-3 border-b border-neutral-100 z-10">
                    <div className="flex items-center gap-2">
                      <TagBadge type="project" value={project} />
                      <span className="text-sm text-neutral-500">{projectDecisions.length} 个决策</span>
                    </div>
                  </div>
                  <div className="divide-y divide-neutral-100">
                    {projectDecisions.map((decision, idx) => {
                      const owner = users.find(u => u.id === decision.ownerId);
                      return (
                        <DecisionCard
                          key={decision.id}
                          decision={decision}
                          owner={owner}
                          delay={150 + groupIdx * 100 + idx * 40}
                        />
                      );
                    })}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-16 text-neutral-400">
                <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p className="text-lg">暂无决策记录</p>
                <p className="text-sm mt-1">议题决议后会在这里记录</p>
              </div>
            )}
          </div>
        )}
      </div>

      {showReport && (
        <div className="bg-white rounded-xl border border-neutral-200 shadow-sm overflow-hidden animate-fadeIn" style={{ animationDelay: '90ms' }}>
          <div className="p-5 border-b border-neutral-100 bg-neutral-50 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-lg text-neutral-900">周报预览</h2>
              <p className="text-sm text-neutral-500 mt-1">
                周期：{weeklyReport.weekRange} ·
                勾选项目：{selectedProjects.length}/{projectNames.length}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={toggleAllProjects}
                  className="flex items-center gap-1.5 text-sm text-neutral-600 hover:text-primary transition-colors"
                >
                  {allSelected ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                  全选
                </button>
                <div className="flex flex-wrap gap-2 max-w-md">
                  {projectNames.map(project => (
                    <button
                      key={project}
                      onClick={() => toggleProject(project)}
                      className={cn(
                        'flex items-center gap-1 px-2.5 py-1 text-xs rounded-lg border transition-all',
                        selectedProjects.includes(project)
                          ? 'bg-primary/10 border-primary/30 text-primary'
                          : 'bg-white border-neutral-200 text-neutral-500 hover:border-neutral-300'
                      )}
                    >
                      {selectedProjects.includes(project)
                        ? <CheckSquare className="w-3.5 h-3.5" />
                        : <Square className="w-3.5 h-3.5" />}
                      {project}
                    </button>
                  ))}
                </div>
              </div>
              <div className="w-px h-8 bg-neutral-200" />
              <button
                onClick={handleExportReport}
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary/90 transition-colors"
              >
                <Download className="w-4 h-4" />
                导出 Markdown
              </button>
            </div>
          </div>

          <div className="p-5 max-h-[600px] overflow-y-auto">
            {weeklyReport.topPicks.length > 0 && (
              <div className="mb-6">
                <h3 className="text-sm font-semibold text-warm-orange uppercase tracking-wide mb-3 flex items-center gap-2">
                  <Star className="w-4 h-4" />
                  本周重要结论
                </h3>
                <div className="space-y-3">
                  {weeklyReport.topPicks.map(pick => (
                    <div key={pick.id} className="p-4 bg-warm-orange/5 rounded-xl border border-warm-orange/20">
                      <div className="flex items-start gap-3">
                        <Star className="w-5 h-5 text-warm-orange flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="font-medium text-neutral-900">{pick.title}</p>
                          <p className="text-sm text-neutral-600 mt-1">{pick.summary}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <TagBadge type="project" value={pick.project} />
                            <span className="text-xs text-neutral-400">
                              {formatRelativeTime(pick.createdAt)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedProjects.length > 0 ? (
              Object.entries(weeklyReport.projects).map(([projectName, data]) => (
                <div key={projectName} className="mb-6 last:mb-0">
                  <h3 className="text-sm font-semibold text-deep-navy uppercase tracking-wide mb-3">
                    {projectName}
                  </h3>

                  {data.posts.length > 0 && (
                    <div className="mb-4">
                      <h4 className="text-xs font-medium text-neutral-500 mb-2 flex items-center gap-1.5">
                        <MessageCircle className="w-3.5 h-3.5" />
                        本周动态
                      </h4>
                      <div className="space-y-2">
                        {data.posts.map(post => {
                          const author = users.find(u => u.id === post.userId);
                          return (
                            <div key={post.id} className="flex items-start gap-3 p-3 rounded-lg bg-neutral-50">
                              <img
                                src={author?.avatar}
                                alt={author?.name}
                                className="w-7 h-7 rounded-full object-cover flex-shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-medium text-neutral-700">{author?.name}</span>
                                  <span className="text-xs text-neutral-400">{formatRelativeTime(post.createdAt)}</span>
                                  <TagBadge type="priority" value={post.priority} />
                                </div>
                                <p className="text-sm text-neutral-600 mt-1">{post.content}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {data.topics.length > 0 && (
                    <div className="mb-4">
                      <h4 className="text-xs font-medium text-neutral-500 mb-2 flex items-center gap-1.5">
                        <MessageCircle className="w-3.5 h-3.5" />
                        议题进展
                      </h4>
                      <div className="space-y-2">
                        {data.topics.map(topic => {
                          const totalVotes = topic.options.reduce((sum, opt) => sum + opt.votes.length, 0);
                          return (
                            <div key={topic.id} className="p-3 rounded-lg bg-neutral-50">
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium text-neutral-700">{topic.title}</p>
                                  <p className="text-xs text-neutral-500 mt-1">{topic.status}</p>
                                </div>
                                <span className="text-xs px-2 py-0.5 rounded-full bg-purple-100 text-purple-600 flex-shrink-0">
                                  {totalVotes} 票
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {data.decisions.length > 0 && (
                    <div className="mb-4">
                      <h4 className="text-xs font-medium text-neutral-500 mb-2 flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5" />
                        形成的决策
                      </h4>
                      <div className="space-y-2">
                        {data.decisions.map(decision => {
                          const owner = users.find(u => u.id === decision.ownerId);
                          return (
                            <div key={decision.id} className="p-3 rounded-lg bg-neutral-50">
                              <p className="text-sm font-medium text-neutral-700">{decision.title}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <img src={owner?.avatar} alt={owner?.name} className="w-4 h-4 rounded-full" />
                                <span className="text-xs text-neutral-500">{owner?.name}</span>
                                <span className="text-xs text-neutral-400">·</span>
                                <span className="text-xs text-neutral-500 flex items-center gap-1">
                                  <Calendar className="w-3 h-3" />
                                  {new Date(decision.deadline).toLocaleDateString('zh-CN')}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {data.newOverdueDecisions.length > 0 && (
                    <div className="mb-4">
                      <h4 className="text-xs font-medium text-red-500 mb-2 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        本周新逾期
                      </h4>
                      <div className="space-y-2">
                        {data.newOverdueDecisions.map(decision => {
                          const owner = users.find(u => u.id === decision.ownerId);
                          return (
                            <div key={decision.id} className="p-3 rounded-lg bg-red-50 border border-red-100">
                              <p className="text-sm font-medium text-red-700">{decision.title}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <img src={owner?.avatar} alt={owner?.name} className="w-4 h-4 rounded-full" />
                                <span className="text-xs text-red-500">{owner?.name}</span>
                                <span className="text-xs text-red-400">·</span>
                                <span className="text-xs text-red-500 flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  逾期 {Math.floor((Date.now() - new Date(decision.deadline).getTime()) / (1000 * 60 * 60 * 24))} 天
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {data.allOverdueDecisions.length > 0 && (
                    <div className="mb-4">
                      <h4 className="text-xs font-medium text-orange-500 mb-2 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        仍未处理的历史逾期
                      </h4>
                      <div className="space-y-2">
                        {data.allOverdueDecisions.map(decision => {
                          const owner = users.find(u => u.id === decision.ownerId);
                          return (
                            <div key={decision.id} className="p-3 rounded-lg bg-orange-50 border border-orange-100">
                              <p className="text-sm font-medium text-orange-700">{decision.title}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <img src={owner?.avatar} alt={owner?.name} className="w-4 h-4 rounded-full" />
                                <span className="text-xs text-orange-500">{owner?.name}</span>
                                <span className="text-xs text-orange-400">·</span>
                                <span className="text-xs text-orange-500 flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  逾期 {Math.floor((Date.now() - new Date(decision.deadline).getTime()) / (1000 * 60 * 60 * 24))} 天
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {data.posts.length === 0 && data.topics.length === 0 &&
                    data.decisions.length === 0 && data.newOverdueDecisions.length === 0 &&
                    data.allOverdueDecisions.length === 0 && (
                      <p className="text-sm text-neutral-400 italic">本周该项目暂无更新</p>
                    )}
                </div>
              ))
            ) : (
              <div className="text-center py-12 text-neutral-400">
                <CheckSquare className="w-10 h-10 mx-auto mb-2 opacity-50" />
                <p className="text-sm">请至少勾选一个项目</p>
              </div>
            )}

            <div className="mt-8 pt-6 border-t border-neutral-100">
              <h3 className="text-sm font-semibold text-deep-navy uppercase tracking-wide mb-3">
                本周数据概览
              </h3>
              <div className="grid grid-cols-4 gap-4">
                <div className="text-center p-4 bg-neutral-50 rounded-xl">
                  <p className="text-2xl font-bold text-deep-navy">{weeklyReport.totalPosts}</p>
                  <p className="text-xs text-neutral-500 mt-1">新动态</p>
                </div>
                <div className="text-center p-4 bg-neutral-50 rounded-xl">
                  <p className="text-2xl font-bold text-purple-600">{weeklyReport.newTopics}</p>
                  <p className="text-xs text-neutral-500 mt-1">新议题</p>
                </div>
                <div className="text-center p-4 bg-neutral-50 rounded-xl">
                  <p className="text-2xl font-bold text-sage-600">{weeklyReport.resolvedTopics}</p>
                  <p className="text-xs text-neutral-500 mt-1">已决议</p>
                </div>
                <div className="text-center p-4 bg-neutral-50 rounded-xl">
                  <p className="text-2xl font-bold text-red-500">{weeklyReport.totalOverdue}</p>
                  <p className="text-xs text-neutral-500 mt-1">逾期决策</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DecisionLog;
