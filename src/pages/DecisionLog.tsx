import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { DecisionCard } from '../components/DecisionCard';
import { ProjectTimeline } from '../components/ProjectTimeline';
import { TagBadge } from '../components/TagBadge';
import { useStore } from '../store/useStore';
import { generateWeeklyReport, buildExportMarkdown, buildProjectRetrospectiveMarkdown } from '../utils/reportUtils';
import { projects } from '../utils/mockData';
import {
  Star, Filter, FileText, Download, Search, Calendar, MessageCircle,
  Clock, AlertTriangle, List, GitBranch, CheckSquare, Square,
  Users, TrendingDown, Zap, BarChart2, Save, Trash2, ChevronDown, ChevronUp,
  Settings, Layers, FileSearch, Sparkles, ClipboardList, Lightbulb, ExternalLink,
  AlertOctagon
} from 'lucide-react';
import { cn } from '../lib/utils';
import type { Decision, WeeklyReportTemplate, User, RetrospectiveActionItem } from '../shared/types';
import { formatRelativeTime } from '../utils/dateUtils';

type StatusFilter = 'all' | Decision['status'];
type ViewMode = 'list' | 'timeline' | 'retrospective';
type ReportGroupBy = 'project' | 'owner';

const statusLabels: Record<StatusFilter, string> = {
  all: '全部',
  pending: '待开始',
  'in-progress': '进行中',
  completed: '已完成',
  overdue: '已逾期',
};

const sectionLabels: Record<keyof WeeklyReportTemplate['sections'], string> = {
  topPicks: '重要结论',
  posts: '本周动态',
  topics: '议题进展',
  decisions: '形成的决策',
  newOverdue: '本周新逾期',
  allOverdue: '历史逾期',
  overview: '数据概览',
};

const actionItemIcons: Record<RetrospectiveActionItem['type'], { icon: React.ElementType; color: string; label: string }> = {
  risk: { icon: AlertTriangle, color: 'text-red-500', label: '风险' },
  followup: { icon: ClipboardList, color: 'text-orange-500', label: '跟进' },
  suggestion: { icon: Lightbulb, color: 'text-blue-500', label: '建议' },
};

const priorityStyles: Record<RetrospectiveActionItem['priority'], { bg: string; text: string; label: string }> = {
  high: { bg: 'bg-red-100', text: 'text-red-700', label: '高' },
  medium: { bg: 'bg-orange-100', text: 'text-orange-700', label: '中' },
  low: { bg: 'bg-blue-100', text: 'text-blue-700', label: '低' },
};

const DecisionLog: React.FC = () => {
  const navigate = useNavigate();
  const [projectFilter, setProjectFilter] = useState('全部');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [showFavorites, setShowFavorites] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showReport, setShowReport] = useState(false);
  const [selectedProjects, setSelectedProjects] = useState<string[]>(projects.filter(p => p !== '全部'));
  const [showTemplateEditor, setShowTemplateEditor] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');
  const [templateSections, setTemplateSections] = useState<WeeklyReportTemplate['sections']>({
    topPicks: true, posts: true, topics: true, decisions: true,
    newOverdue: true, allOverdue: true, overview: true,
  });
  const [templateGroupBy, setTemplateGroupBy] = useState<ReportGroupBy>('project');
  const [templateIncludeDetails, setTemplateIncludeDetails] = useState(true);

  const decisions = useStore(state => state.decisions);
  const users = useStore(state => state.users);
  const topics = useStore(state => state.topics);
  const posts = useStore(state => state.posts);
  const getProjectTimeline = useStore(state => state.getProjectTimeline);
  const getProjectRetrospective = useStore(state => state.getProjectRetrospective);
  const reportTemplates = useStore(state => state.reportTemplates);
  const activeReportTemplateId = useStore(state => state.activeReportTemplateId);
  const saveReportTemplate = useStore(state => state.saveReportTemplate);
  const deleteReportTemplate = useStore(state => state.deleteReportTemplate);
  const setActiveReportTemplate = useStore(state => state.setActiveReportTemplate);
  const getActiveReportTemplate = useStore(state => state.getActiveReportTemplate);

  const projectNames = projects.filter(p => p !== '全部');
  const activeTemplate = getActiveReportTemplate();

  const restoreTemplateSettings = (template: WeeklyReportTemplate | null) => {
    if (template) {
      setTemplateSections(template.sections);
      setTemplateGroupBy(template.groupBy);
      setTemplateIncludeDetails(template.includeOverdueDetails);
      if (template.selectedProjects && template.selectedProjects.length > 0) {
        setSelectedProjects(template.selectedProjects);
      }
    }
  };

  useEffect(() => {
    restoreTemplateSettings(activeTemplate);
  }, []);

  useEffect(() => {
    restoreTemplateSettings(activeTemplate);
  }, [activeReportTemplateId]);

  const currentTemplate: WeeklyReportTemplate | null = activeTemplate
    ? { ...activeTemplate, sections: templateSections, groupBy: templateGroupBy, includeOverdueDetails: templateIncludeDetails }
    : null;

  const weeklyReport = generateWeeklyReport(
    decisions, posts, topics,
    topics.filter(t => {
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      return new Date(t.createdAt) >= weekAgo;
    }).length,
    topics.filter(t => {
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      return t.status === 'resolved' && new Date(t.lastActivityAt) >= weekAgo;
    }).length,
    selectedProjects,
    currentTemplate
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

  const groupedByOwner = filteredDecisions.reduce((acc, decision) => {
    if (!acc[decision.ownerId]) acc[decision.ownerId] = [];
    acc[decision.ownerId].push(decision);
    return acc;
  }, {} as Record<string, Decision[]>);

  const projectTimeline = projectFilter !== '全部'
    ? getProjectTimeline(projectFilter)
    : [];

  const retrospective = projectFilter !== '全部'
    ? getProjectRetrospective(projectFilter)
    : null;

  const handleExportReport = () => {
    const content = buildExportMarkdown(weeklyReport, users, currentTemplate);
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `周报_${new Date().toLocaleDateString('zh-CN')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportRetrospective = () => {
    if (!retrospective) return;
    const content = buildProjectRetrospectiveMarkdown(retrospective, users);
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `项目复盘_${projectFilter}_${new Date().toLocaleDateString('zh-CN')}.md`;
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

  const toggleSection = (key: keyof WeeklyReportTemplate['sections']) => {
    setTemplateSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSaveTemplate = () => {
    if (!newTemplateName.trim()) return;
    const saved = saveReportTemplate({
      name: newTemplateName.trim(),
      sections: templateSections,
      groupBy: templateGroupBy,
      includeOverdueDetails: templateIncludeDetails,
      selectedProjects: selectedProjects.length > 0 ? [...selectedProjects] : null,
      isDefault: false,
    });
    setActiveReportTemplate(saved.id);
    setNewTemplateName('');
  };

  const handleDeleteTemplate = (id: string) => {
    deleteReportTemplate(id);
  };

  const handleActionItemNavigate = (item: RetrospectiveActionItem) => {
    if (item.relatedType === 'decision') {
      const decision = decisions.find(d => d.id === item.relatedId);
      if (decision) {
        setProjectFilter(decision.project);
        setViewMode('list');
      }
    } else if (item.relatedType === 'topic') {
      navigate(`/topics/${item.relatedId}`);
    }
  };

  const allSelected = selectedProjects.length === projectNames.length;
  const hasSelection = selectedProjects.length > 0;

  const renderOwnerGroupSections = (data: { posts: any[]; topics: any[]; decisions: any[]; newOverdueDecisions: any[]; allOverdueDecisions: any[] }) => (
    <>
      {templateSections.posts && data.posts.length > 0 && (
        <div className="mb-4">
          <h4 className="text-xs font-medium text-neutral-500 mb-2 flex items-center gap-1.5">
            <MessageCircle className="w-3.5 h-3.5" />
            本周动态
          </h4>
          <div className="space-y-2">
            {data.posts.map((post: any) => {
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

      {templateSections.topics && data.topics.length > 0 && (
        <div className="mb-4">
          <h4 className="text-xs font-medium text-neutral-500 mb-2 flex items-center gap-1.5">
            <MessageCircle className="w-3.5 h-3.5" />
            议题进展
          </h4>
          <div className="space-y-2">
            {data.topics.map((topic: any) => {
              const totalVotes = topic.options.reduce((sum: number, opt: any) => sum + opt.votes.length, 0);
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

      {templateSections.decisions && data.decisions.length > 0 && (
        <div className="mb-4">
          <h4 className="text-xs font-medium text-neutral-500 mb-2 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" />
            形成的决策
          </h4>
          <div className="space-y-2">
            {data.decisions.map((decision: any) => {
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

      {templateSections.newOverdue && data.newOverdueDecisions.length > 0 && (
        <div className="mb-4">
          <h4 className="text-xs font-medium text-red-500 mb-2 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" />
            本周新逾期
          </h4>
          <div className="space-y-2">
            {data.newOverdueDecisions.map((decision: any) => {
              const owner = users.find(u => u.id === decision.ownerId);
              const days = Math.floor((Date.now() - new Date(decision.deadline).getTime()) / (1000 * 60 * 60 * 24));
              return (
                <div key={decision.id} className="p-3 rounded-lg bg-red-50 border border-red-100">
                  <p className="text-sm font-medium text-red-700">{decision.title}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <img src={owner?.avatar} alt={owner?.name} className="w-4 h-4 rounded-full" />
                    <span className="text-xs text-red-500">{owner?.name}</span>
                    <span className="text-xs text-red-400">·</span>
                    <span className="text-xs text-red-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> 逾期 {days} 天
                    </span>
                  </div>
                  {templateIncludeDetails && (
                    <p className="text-xs text-red-600/80 mt-1">结论：{decision.conclusion}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {templateSections.allOverdue && data.allOverdueDecisions.length > 0 && (
        <div className="mb-4">
          <h4 className="text-xs font-medium text-orange-500 mb-2 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            仍未处理的历史逾期
          </h4>
          <div className="space-y-2">
            {data.allOverdueDecisions.map((decision: any) => {
              const owner = users.find(u => u.id === decision.ownerId);
              const days = Math.floor((Date.now() - new Date(decision.deadline).getTime()) / (1000 * 60 * 60 * 24));
              return (
                <div key={decision.id} className="p-3 rounded-lg bg-orange-50 border border-orange-100">
                  <p className="text-sm font-medium text-orange-700">{decision.title}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <img src={owner?.avatar} alt={owner?.name} className="w-4 h-4 rounded-full" />
                    <span className="text-xs text-orange-500">{owner?.name}</span>
                    <span className="text-xs text-orange-400">·</span>
                    <span className="text-xs text-orange-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> 逾期 {days} 天
                    </span>
                  </div>
                  {templateIncludeDetails && (
                    <p className="text-xs text-orange-600/80 mt-1">结论：{decision.conclusion}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );

  const renderDecisionsList = () => {
    if (templateGroupBy === 'owner') {
      return Object.entries(groupedByOwner).map(([ownerId, ownerDecisions], groupIdx) => {
        const owner = users.find(u => u.id === ownerId);
        return (
          <div key={ownerId}>
            <div className="sticky top-0 bg-white/95 backdrop-blur-sm px-5 py-3 border-b border-neutral-100 z-10">
              <div className="flex items-center gap-2">
                <img src={owner?.avatar} alt={owner?.name} className="w-6 h-6 rounded-full" />
                <span className="text-sm font-medium text-neutral-700">{owner?.name || '未分配'}</span>
                <span className="text-sm text-neutral-500">{ownerDecisions.length} 个决策</span>
              </div>
            </div>
            <div className="divide-y divide-neutral-100">
              {ownerDecisions.map((decision, idx) => {
                const ownerUser = users.find(u => u.id === decision.ownerId);
                return (
                  <DecisionCard
                    key={decision.id}
                    decision={decision}
                    owner={ownerUser}
                    delay={150 + groupIdx * 100 + idx * 40}
                  />
                );
              })}
            </div>
          </div>
        );
      });
    }

    return Object.entries(groupedByProject).map(([project, projectDecisions], groupIdx) => (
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
    ));
  };

  const renderActionItems = () => {
    if (!retrospective || !retrospective.actionItems || retrospective.actionItems.length === 0) return null;

    const grouped = {
      risk: retrospective.actionItems.filter(i => i.type === 'risk'),
      followup: retrospective.actionItems.filter(i => i.type === 'followup'),
      suggestion: retrospective.actionItems.filter(i => i.type === 'suggestion'),
    };

    const allItems = [...grouped.risk, ...grouped.followup, ...grouped.suggestion];

    return (
      <div className="mb-5">
        <h4 className="text-sm font-semibold text-neutral-800 mb-3 flex items-center gap-2">
          <AlertOctagon className="w-4 h-4 text-primary" />
          行动项
        </h4>
        <div className="space-y-2">
          {allItems.map(item => {
            const typeConfig = actionItemIcons[item.type];
            const priorityConfig = priorityStyles[item.priority];
            const TypeIcon = typeConfig.icon;
            const suggestedOwner = item.suggestedOwnerId
              ? users.find(u => u.id === item.suggestedOwnerId)
              : null;

            return (
              <div key={item.id} className="p-3 rounded-lg bg-neutral-50 border border-neutral-200">
                <div className="flex items-start gap-3">
                  <TypeIcon className={cn('w-4 h-4 mt-0.5 flex-shrink-0', typeConfig.color)} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-neutral-700">{item.title}</span>
                      <span className={cn('text-xs px-1.5 py-0.5 rounded', typeConfig.color === 'text-red-500' ? 'bg-red-50 text-red-600' : typeConfig.color === 'text-orange-500' ? 'bg-orange-50 text-orange-600' : 'bg-blue-50 text-blue-600')}>
                        {typeConfig.label}
                      </span>
                      <span className={cn('text-xs px-1.5 py-0.5 rounded', priorityConfig.bg, priorityConfig.text)}>
                        {priorityConfig.label}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-500 mt-1">{item.description}</p>
                    <div className="flex items-center gap-3 mt-2">
                      {suggestedOwner && (
                        <div className="flex items-center gap-1.5">
                          <img src={suggestedOwner.avatar} alt={suggestedOwner.name} className="w-4 h-4 rounded-full" />
                          <span className="text-xs text-neutral-500">{suggestedOwner.name}</span>
                        </div>
                      )}
                      {item.relatedId && (
                        <button
                          onClick={() => handleActionItemNavigate(item)}
                          className="inline-flex items-center gap-1 text-xs text-primary hover:text-primary/80 transition-colors"
                        >
                          <ExternalLink className="w-3 h-3" />
                          {item.relatedTitle || '查看关联'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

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

            <div className="flex items-center gap-2 flex-wrap">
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
                  disabled={projectFilter === '全部'}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all',
                    viewMode === 'timeline'
                      ? 'bg-white text-primary shadow-sm'
                      : 'text-neutral-500 hover:text-neutral-700',
                    projectFilter === '全部' && 'opacity-40 cursor-not-allowed'
                  )}
                >
                  <GitBranch className="w-4 h-4" />
                  时间线
                </button>
                <button
                  onClick={() => setViewMode('retrospective')}
                  disabled={projectFilter === '全部'}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all',
                    viewMode === 'retrospective'
                      ? 'bg-white text-primary shadow-sm'
                      : 'text-neutral-500 hover:text-neutral-700',
                    projectFilter === '全部' && 'opacity-40 cursor-not-allowed'
                  )}
                >
                  <Sparkles className="w-4 h-4" />
                  复盘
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
        ) : projectFilter !== '全部' && viewMode === 'retrospective' && retrospective ? (
          <div className="p-5 max-h-[800px] overflow-y-auto">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                <h3 className="font-semibold text-lg text-neutral-900">
                  {projectFilter} · 项目复盘
                </h3>
              </div>
              <button
                onClick={handleExportRetrospective}
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
              >
                <Download className="w-4 h-4" />
                导出复盘 Markdown
              </button>
            </div>

            <div className="mb-5 p-4 bg-gradient-to-r from-deep-navy/5 to-primary/5 rounded-xl border border-deep-navy/10">
              <div className="flex items-center gap-2 mb-2">
                <BarChart2 className="w-5 h-5 text-deep-navy" />
                <span className="font-semibold text-deep-navy">项目周期</span>
                <span className="text-sm text-neutral-500">
                  {new Date(retrospective.duration.startDate).toLocaleDateString('zh-CN')} - {new Date(retrospective.duration.endDate).toLocaleDateString('zh-CN')}
                  （共 {retrospective.duration.totalDays} 天）
                </span>
              </div>
              <div className="space-y-1 mt-2">
                {retrospective.overallInsights.map((insight, idx) => (
                  <p key={idx} className="text-sm text-neutral-700 flex items-start gap-2">
                    <span className="text-primary mt-0.5">✦</span>
                    {insight}
                  </p>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 mb-5">
              <div className="p-4 rounded-xl border border-neutral-200 bg-white">
                <div className="flex items-center gap-2 mb-2">
                  <MessageCircle className="w-4 h-4 text-blue-500" />
                  <span className="font-medium text-sm text-neutral-700">讨论阶段</span>
                </div>
                <p className="text-2xl font-bold text-deep-navy">{retrospective.phaseSummary.discussionPhase.topicCount}</p>
                <div className="mt-2 space-y-1 text-xs text-neutral-500">
                  <p>进行中：{retrospective.phaseSummary.discussionPhase.activeTopics.length}</p>
                  <p>已决议：{retrospective.phaseSummary.discussionPhase.resolvedTopics.length}</p>
                  <p>停滞：{retrospective.phaseSummary.discussionPhase.stagnantTopics.length}</p>
                </div>
              </div>
              <div className="p-4 rounded-xl border border-neutral-200 bg-white">
                <div className="flex items-center gap-2 mb-2">
                  <Zap className="w-4 h-4 text-purple-500" />
                  <span className="font-medium text-sm text-neutral-700">投票阶段</span>
                </div>
                <p className="text-2xl font-bold text-deep-navy">{retrospective.phaseSummary.votingPhase.totalVotes}</p>
                <div className="mt-2 space-y-1 text-xs text-neutral-500">
                  <p>全票通过：{retrospective.phaseSummary.votingPhase.unanimousVotes.length} 次</p>
                  <p>接近票数：{retrospective.phaseSummary.votingPhase.closeVotes.length} 次</p>
                </div>
              </div>
              <div className="p-4 rounded-xl border border-neutral-200 bg-white">
                <div className="flex items-center gap-2 mb-2">
                  <FileText className="w-4 h-4 text-sage" />
                  <span className="font-medium text-sm text-neutral-700">执行阶段</span>
                </div>
                <p className="text-2xl font-bold text-deep-navy">{retrospective.phaseSummary.executionPhase.decisionCount}</p>
                <div className="mt-2 space-y-1 text-xs text-neutral-500">
                  <p>完成：{retrospective.phaseSummary.executionPhase.completedCount}</p>
                  <p>逾期：{retrospective.phaseSummary.executionPhase.overdueCount}</p>
                  {retrospective.phaseSummary.executionPhase.avgDaysToComplete !== null && (
                    <p>平均周期：约 {Math.round(retrospective.phaseSummary.executionPhase.avgDaysToComplete)} 天</p>
                  )}
                </div>
              </div>
            </div>

            {retrospective.phaseSummary.discussionPhase.topDiscussedTopics.length > 0 && (
              <div className="mb-5">
                <h4 className="text-sm font-semibold text-neutral-800 mb-3 flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-blue-500" />
                  讨论最活跃的议题
                </h4>
                <div className="space-y-2">
                  {retrospective.phaseSummary.discussionPhase.topDiscussedTopics.map(({ topic, commentCount }, idx) => (
                    <div key={idx} className="p-3 rounded-lg bg-blue-50/50 border border-blue-100 flex justify-between items-center">
                      <span className="text-sm text-neutral-700">{topic.title}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-600">{commentCount} 条</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {retrospective.phaseSummary.votingPhase.voteImpacts.filter(v => v.totalVotes > 0).length > 0 && (
              <div className="mb-5">
                <h4 className="text-sm font-semibold text-neutral-800 mb-3 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-purple-500" />
                  影响决策的关键投票
                </h4>
                <div className="space-y-2">
                  {retrospective.phaseSummary.votingPhase.voteImpacts.filter(v => v.totalVotes > 0).slice(0, 5).map((vote, idx) => (
                    <div key={idx} className="p-3 rounded-lg bg-purple-50/50 border border-purple-100">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm font-medium text-neutral-700">{vote.topicTitle}</span>
                        <div className="flex gap-1.5 items-center">
                          {vote.ledToDecision && (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-sage/10 text-sage">已形成决策</span>
                          )}
                          <span className="text-xs px-2 py-0.5 rounded-full bg-purple-100 text-purple-600">
                            {vote.winningVotes}/{vote.totalVotes} · 差距 {vote.margin}
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-neutral-600">胜出：{vote.winningOptionText}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {retrospective.phaseSummary.executionPhase.slowProgressOwnerChanges.length > 0 && (
              <div className="mb-5">
                <h4 className="text-sm font-semibold text-neutral-800 mb-3 flex items-center gap-2">
                  <TrendingDown className="w-4 h-4 text-red-500" />
                  交接后进度变慢的情况
                </h4>
                <div className="space-y-2">
                  {retrospective.phaseSummary.executionPhase.slowProgressOwnerChanges.map((change, idx) => {
                    const prev = users.find(u => u.id === change.previousOwnerId);
                    const next = users.find(u => u.id === change.newOwnerId);
                    return (
                      <div key={idx} className="p-3 rounded-lg bg-red-50/50 border border-red-100 flex items-center gap-3">
                        <Users className="w-4 h-4 text-red-500 flex-shrink-0" />
                        <div className="flex-1">
                          <p className="text-sm text-neutral-700">
                            <span className="font-medium">{prev?.name}</span>
                            <span className="mx-1">→</span>
                            <span className="font-medium">{next?.name}</span>
                          </p>
                          <p className="text-xs text-neutral-500">
                            {new Date(change.changedAt).toLocaleDateString('zh-CN')}
                            {change.becameOverdueAfterChange && ' · 交接后发生逾期'}
                            {!change.becameOverdueAfterChange && change.daysToCompleteAfterChange &&
                              ` · 交接后耗时 ${change.daysToCompleteAfterChange} 天`}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {renderActionItems()}

            {retrospective.participants.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-neutral-800 mb-3 flex items-center gap-2">
                  <Users className="w-4 h-4 text-sage" />
                  参与人员贡献
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  {retrospective.participants.slice(0, 6).map(p => {
                    const user = users.find(u => u.id === p.userId);
                    return (
                      <div key={p.userId} className="p-3 rounded-lg bg-neutral-50 border border-neutral-200 flex items-center gap-3">
                        <img src={user?.avatar} alt={user?.name} className="w-8 h-8 rounded-full" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-neutral-700 truncate">{user?.name}</p>
                          <p className="text-xs text-neutral-500">
                            动态 {p.postCount} · 议题 {p.topicCount} · 投票 {p.voteCount}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="max-h-[700px] overflow-y-auto">
            {Object.entries(templateGroupBy === 'owner' ? groupedByOwner : groupedByProject).length > 0 ? (
              renderDecisionsList()
            ) : (
              <div className="text-center py-16 text-neutral-400">
                <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p className="text-lg">暂无决策记录</p>
                <p className="text-sm mt-1">{projectFilter === '全部' ? '议题决议后会在这里记录' : '请选择其他项目查看'}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {showReport && (
        <div className="bg-white rounded-xl border border-neutral-200 shadow-sm overflow-hidden animate-fadeIn" style={{ animationDelay: '90ms' }}>
          <div className="p-5 border-b border-neutral-100 bg-neutral-50 flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h2 className="font-semibold text-lg text-neutral-900">周报预览</h2>
              <p className="text-sm text-neutral-500 mt-1">
                周期：{weeklyReport.weekRange} ·
                勾选项目：{selectedProjects.length}/{projectNames.length}
                {activeTemplate && ` · 模板：${activeTemplate.name}`}
              </p>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              {reportTemplates.length > 0 && (
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-neutral-400" />
                  <select
                    value={activeReportTemplateId || ''}
                    onChange={(e) => setActiveReportTemplate(e.target.value || null)}
                    className="px-3 py-2 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-white"
                  >
                    <option value="">默认配置</option>
                    {reportTemplates.map(t => (
                      <option key={t.id} value={t.id}>{t.name}{t.isDefault ? '（默认）' : ''}</option>
                    ))}
                  </select>
                </div>
              )}

              <button
                onClick={() => setShowTemplateEditor(!showTemplateEditor)}
                className={cn(
                  'inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all',
                  showTemplateEditor
                    ? 'bg-primary/10 text-primary border border-primary/30'
                    : 'bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                )}
              >
                <Settings className="w-4 h-4" />
                模板设置
                {showTemplateEditor ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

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
                disabled={!hasSelection}
                className={cn(
                  'inline-flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors',
                  hasSelection
                    ? 'bg-primary text-white hover:bg-primary/90'
                    : 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
                )}
              >
                <Download className="w-4 h-4" />
                导出 Markdown
              </button>
            </div>
          </div>

          {showTemplateEditor && (
            <div className="p-5 border-b border-neutral-100 bg-neutral-50/50 space-y-4">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="flex-1 min-w-[200px]">
                  <p className="text-xs font-medium text-neutral-600 mb-2">分组方式</p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setTemplateGroupBy('project')}
                      className={cn(
                        'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm border transition-all',
                        templateGroupBy === 'project'
                          ? 'bg-primary/10 border-primary/30 text-primary'
                          : 'bg-white border-neutral-200 text-neutral-600 hover:border-neutral-300'
                      )}
                    >
                      <Layers className="w-4 h-4" /> 按项目
                    </button>
                    <button
                      onClick={() => setTemplateGroupBy('owner')}
                      className={cn(
                        'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm border transition-all',
                        templateGroupBy === 'owner'
                          ? 'bg-primary/10 border-primary/30 text-primary'
                          : 'bg-white border-neutral-200 text-neutral-600 hover:border-neutral-300'
                      )}
                    >
                      <Users className="w-4 h-4" /> 按负责人
                    </button>
                  </div>
                </div>

                <div className="flex-1 min-w-[200px]">
                  <p className="text-xs font-medium text-neutral-600 mb-2">包含板块</p>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(sectionLabels).map(([key, label]) => (
                      <button
                        key={key}
                        onClick={() => toggleSection(key as keyof WeeklyReportTemplate['sections'])}
                        className={cn(
                          'flex items-center gap-1 px-2.5 py-1 text-xs rounded-lg border transition-all',
                          templateSections[key as keyof WeeklyReportTemplate['sections']]
                            ? 'bg-primary/10 border-primary/30 text-primary'
                            : 'bg-white border-neutral-200 text-neutral-500 hover:border-neutral-300'
                        )}
                      >
                        {templateSections[key as keyof WeeklyReportTemplate['sections']]
                          ? <CheckSquare className="w-3.5 h-3.5" />
                          : <Square className="w-3.5 h-3.5" />}
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex-1 min-w-[200px]">
                  <p className="text-xs font-medium text-neutral-600 mb-2">导出设置</p>
                  <label className="flex items-center gap-2 text-sm text-neutral-700 cursor-pointer">
                    {templateIncludeDetails
                      ? <CheckSquare className="w-4 h-4 text-primary" />
                      : <Square className="w-4 h-4 text-neutral-400" />}
                    <span onClick={() => setTemplateIncludeDetails(!templateIncludeDetails)}>
                      逾期事项包含结论详情
                    </span>
                  </label>
                </div>
              </div>

              <div className="pt-3 border-t border-neutral-200 flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-2 flex-1 min-w-[300px]">
                  <input
                    type="text"
                    placeholder="模板名称..."
                    value={newTemplateName}
                    onChange={(e) => setNewTemplateName(e.target.value)}
                    className="flex-1 px-3 py-2 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-white"
                  />
                  <button
                    onClick={handleSaveTemplate}
                    disabled={!newTemplateName.trim()}
                    className={cn(
                      'inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                      newTemplateName.trim()
                        ? 'bg-primary text-white hover:bg-primary/90'
                        : 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
                    )}
                  >
                    <Save className="w-4 h-4" />
                    保存为模板
                  </button>
                </div>

                {reportTemplates.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {reportTemplates.map(t => (
                      <div key={t.id} className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-neutral-200 bg-white text-sm">
                        <span className={cn(t.isDefault && 'font-medium text-primary')}>
                          {t.name}{t.isDefault && ' ✓'}
                        </span>
                        <button
                          onClick={() => handleDeleteTemplate(t.id)}
                          className="text-neutral-400 hover:text-red-500 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="p-5 max-h-[600px] overflow-y-auto">
            {!hasSelection ? (
              <div className="text-center py-16 text-neutral-400">
                <FileSearch className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p className="text-lg">请至少勾选一个项目</p>
                <p className="text-sm mt-1">当前未选择任何项目，预览和导出均为空内容</p>
              </div>
            ) : (
              <>
                {templateSections.topPicks && weeklyReport.topPicks.length > 0 && (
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

                {templateGroupBy === 'owner' ? (
                  Object.entries(weeklyReport.ownerGroups).map(([ownerId, data]) => {
                    const owner = users.find(u => u.id === ownerId);
                    return (
                      <div key={ownerId} className="mb-6 last:mb-0">
                        <h3 className="text-sm font-semibold text-deep-navy uppercase tracking-wide mb-3 flex items-center gap-2">
                          <img src={owner?.avatar} alt={owner?.name} className="w-5 h-5 rounded-full" />
                          {owner?.name || '未分配'}
                        </h3>

                        {renderOwnerGroupSections(data)}

                        {(!templateSections.posts || data.posts.length === 0) &&
                         (!templateSections.topics || data.topics.length === 0) &&
                         (!templateSections.decisions || data.decisions.length === 0) &&
                         (!templateSections.newOverdue || data.newOverdueDecisions.length === 0) &&
                         (!templateSections.allOverdue || data.allOverdueDecisions.length === 0) && (
                          <p className="text-sm text-neutral-400 italic">本周该负责人暂无更新</p>
                        )}
                      </div>
                    );
                  })
                ) : (
                  Object.entries(weeklyReport.projects).map(([projectName, data]) => (
                    <div key={projectName} className="mb-6 last:mb-0">
                      <h3 className="text-sm font-semibold text-deep-navy uppercase tracking-wide mb-3">
                        {projectName}
                      </h3>

                      {templateSections.posts && data.posts.length > 0 && (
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

                      {templateSections.topics && data.topics.length > 0 && (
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

                      {templateSections.decisions && data.decisions.length > 0 && (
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

                      {templateSections.newOverdue && data.newOverdueDecisions.length > 0 && (
                        <div className="mb-4">
                          <h4 className="text-xs font-medium text-red-500 mb-2 flex items-center gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            本周新逾期
                          </h4>
                          <div className="space-y-2">
                            {data.newOverdueDecisions.map(decision => {
                              const owner = users.find(u => u.id === decision.ownerId);
                              const days = Math.floor((Date.now() - new Date(decision.deadline).getTime()) / (1000 * 60 * 60 * 24));
                              return (
                                <div key={decision.id} className="p-3 rounded-lg bg-red-50 border border-red-100">
                                  <p className="text-sm font-medium text-red-700">{decision.title}</p>
                                  <div className="flex items-center gap-2 mt-1">
                                    <img src={owner?.avatar} alt={owner?.name} className="w-4 h-4 rounded-full" />
                                    <span className="text-xs text-red-500">{owner?.name}</span>
                                    <span className="text-xs text-red-400">·</span>
                                    <span className="text-xs text-red-500 flex items-center gap-1">
                                      <Clock className="w-3 h-3" /> 逾期 {days} 天
                                    </span>
                                  </div>
                                  {templateIncludeDetails && (
                                    <p className="text-xs text-red-600/80 mt-1">结论：{decision.conclusion}</p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {templateSections.allOverdue && data.allOverdueDecisions.length > 0 && (
                        <div className="mb-4">
                          <h4 className="text-xs font-medium text-orange-500 mb-2 flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5" />
                            仍未处理的历史逾期
                          </h4>
                          <div className="space-y-2">
                            {data.allOverdueDecisions.map(decision => {
                              const owner = users.find(u => u.id === decision.ownerId);
                              const days = Math.floor((Date.now() - new Date(decision.deadline).getTime()) / (1000 * 60 * 60 * 24));
                              return (
                                <div key={decision.id} className="p-3 rounded-lg bg-orange-50 border border-orange-100">
                                  <p className="text-sm font-medium text-orange-700">{decision.title}</p>
                                  <div className="flex items-center gap-2 mt-1">
                                    <img src={owner?.avatar} alt={owner?.name} className="w-4 h-4 rounded-full" />
                                    <span className="text-xs text-orange-500">{owner?.name}</span>
                                    <span className="text-xs text-orange-400">·</span>
                                    <span className="text-xs text-orange-500 flex items-center gap-1">
                                      <Clock className="w-3 h-3" /> 逾期 {days} 天
                                    </span>
                                  </div>
                                  {templateIncludeDetails && (
                                    <p className="text-xs text-orange-600/80 mt-1">结论：{decision.conclusion}</p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {(!templateSections.posts || data.posts.length === 0) &&
                       (!templateSections.topics || data.topics.length === 0) &&
                       (!templateSections.decisions || data.decisions.length === 0) &&
                       (!templateSections.newOverdue || data.newOverdueDecisions.length === 0) &&
                       (!templateSections.allOverdue || data.allOverdueDecisions.length === 0) && (
                        <p className="text-sm text-neutral-400 italic">本周该项目暂无更新</p>
                      )}
                    </div>
                  ))
                )}

                {templateSections.overview && (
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
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default DecisionLog;
