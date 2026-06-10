import type {
  Decision, Post, Topic, WeeklyReport, ProjectWeeklyData, OwnerWeeklyData, User,
  ProjectRetrospective, WeeklyReportTemplate
} from '../shared/types';
import { getWeekRange, generateId } from './dateUtils';

export const generateWeeklyReport = (
  decisions: Decision[],
  posts: Post[],
  topics: Topic[],
  topicsCreated: number,
  topicsResolved: number,
  selectedProjects?: string[],
  template?: WeeklyReportTemplate | null
): WeeklyReport => {
  const { start, end } = getWeekRange();
  const weekStart = start.toISOString();
  const weekEnd = end.toISOString();

  const sections = template?.sections || {
    topPicks: true, posts: true, topics: true, decisions: true,
    newOverdue: true, allOverdue: true, overview: true,
  };

  const weekDecisions = decisions.filter(d => {
    const date = new Date(d.createdAt);
    return date >= start && date <= end;
  });

  const weekPosts = posts.filter(p => {
    const date = new Date(p.createdAt);
    return date >= start && date <= end;
  });

  const weekTopics = topics.filter(t => {
    const date = new Date(t.createdAt);
    return date >= start && date <= end;
  });

  const weekTopicsResolved = topics.filter(t => {
    return t.status === 'resolved' && new Date(t.lastActivityAt) >= start && new Date(t.lastActivityAt) <= end;
  });

  const newOverdueDecisions = decisions.filter(d => {
    if (d.status !== 'overdue') return false;
    const deadline = new Date(d.deadline);
    return deadline >= start && deadline <= end;
  });

  const allOverdueDecisions = decisions.filter(d => d.status === 'overdue');

  let allProjects = new Set<string>();
  weekPosts.forEach(p => allProjects.add(p.project));
  weekDecisions.forEach(d => allProjects.add(d.project));
  weekTopics.forEach(t => allProjects.add(t.project));
  newOverdueDecisions.forEach(d => allProjects.add(d.project));
  allOverdueDecisions.forEach(d => allProjects.add(d.project));

  let projectNames = Array.from(allProjects);
  const effectiveSelectedProjects = selectedProjects && selectedProjects.length > 0
    ? selectedProjects
    : template?.selectedProjects && template.selectedProjects.length > 0
      ? template.selectedProjects
      : null;

  if (effectiveSelectedProjects) {
    projectNames = projectNames.filter(p => effectiveSelectedProjects.includes(p));
  }

  const projects: Record<string, ProjectWeeklyData> = {};
  projectNames.forEach(project => {
    projects[project] = {
      posts: sections.posts ? weekPosts.filter(p => p.project === project) : [],
      topics: sections.topics ? weekTopicsResolved.filter(t => t.project === project) : [],
      decisions: sections.decisions ? weekDecisions.filter(d => d.project === project) : [],
      newOverdueDecisions: sections.newOverdue ? newOverdueDecisions.filter(d => d.project === project) : [],
      allOverdueDecisions: sections.allOverdue ? allOverdueDecisions.filter(d => d.project === project) : [],
    };
  });

  const ownerGroups: Record<string, OwnerWeeklyData> = {};
  const ownerIds = new Set<string>();
  weekDecisions.forEach(d => ownerIds.add(d.ownerId));
  weekPosts.forEach(p => ownerIds.add(p.userId));
  weekTopicsResolved.forEach(t => {
    t.options.forEach(opt => opt.votes.forEach(v => ownerIds.add(v)));
  });
  newOverdueDecisions.forEach(d => ownerIds.add(d.ownerId));
  allOverdueDecisions.forEach(d => ownerIds.add(d.ownerId));

  ownerIds.forEach(ownerId => {
    const ownerPosts = sections.posts ? weekPosts.filter(p => p.userId === ownerId) : [];
    const ownerTopics = sections.topics ? weekTopicsResolved.filter(t =>
      t.options.some(opt => opt.votes.includes(ownerId))
    ) : [];
    const ownerDecisions = sections.decisions ? weekDecisions.filter(d => d.ownerId === ownerId) : [];
    const ownerNewOverdue = sections.newOverdue ? newOverdueDecisions.filter(d => d.ownerId === ownerId) : [];
    const ownerAllOverdue = sections.allOverdue ? allOverdueDecisions.filter(d => d.ownerId === ownerId) : [];

    ownerGroups[ownerId] = {
      ownerId,
      posts: ownerPosts,
      topics: ownerTopics,
      decisions: ownerDecisions,
      newOverdueDecisions: ownerNewOverdue,
      allOverdueDecisions: ownerAllOverdue,
    };
  });

  let topPicks: WeeklyReport['topPicks'] = [];
  if (sections.topPicks) {
    const filteredDecisions = effectiveSelectedProjects
      ? weekDecisions.filter(d => effectiveSelectedProjects.includes(d.project))
      : weekDecisions;
    topPicks = filteredDecisions
      .filter(d => d.isFavorite)
      .map(d => ({
        id: d.id,
        title: d.title,
        summary: d.conclusion,
        project: d.project,
        createdAt: d.createdAt,
      }))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  return {
    weekRange: `${start.toLocaleDateString('zh-CN')} - ${end.toLocaleDateString('zh-CN')}`,
    weekStart,
    weekEnd,
    totalPosts: sections.posts ? weekPosts.length : 0,
    newTopics: topicsCreated,
    resolvedTopics: topicsResolved,
    totalDecisions: sections.decisions ? weekDecisions.length : 0,
    totalOverdue: sections.allOverdue ? allOverdueDecisions.length : 0,
    projects,
    ownerGroups,
    topPicks,
  };
};

const renderDataSection = (
  lines: string[],
  data: ProjectWeeklyData | OwnerWeeklyData,
  users: User[],
  sections: WeeklyReportTemplate['sections'],
  includeOverdueDetails: boolean,
  isOwnerGroup?: boolean
): void => {
  if (sections.posts && data.posts.length > 0) {
    lines.push(`### 📝 本周动态`);
    data.posts.forEach(post => {
      const author = users.find(u => u.id === post.userId);
      const date = new Date(post.createdAt).toLocaleDateString('zh-CN');
      lines.push(`- **[${date}] ${author?.name}** (${post.priority}): ${post.content}`);
    });
    lines.push('');
  }

  if (sections.topics && data.topics.length > 0) {
    lines.push(`### 💬 议题进展`);
    data.topics.forEach(topic => {
      const totalVotes = topic.options.reduce((sum, opt) => sum + opt.votes.length, 0);
      lines.push(`- **${topic.title}** (${totalVotes} 票, ${topic.status})`);
    });
    lines.push('');
  }

  if (sections.decisions && data.decisions.length > 0) {
    lines.push(`### ✅ 形成的决策`);
    data.decisions.forEach(decision => {
      const owner = users.find(u => u.id === decision.ownerId);
      const deadline = new Date(decision.deadline).toLocaleDateString('zh-CN');
      lines.push(`- **${decision.title}** (负责人: ${owner?.name}, 截止: ${deadline})`);
      lines.push(`  ${decision.conclusion}`);
    });
    lines.push('');
  }

  if (sections.newOverdue && data.newOverdueDecisions.length > 0) {
    lines.push(`### 🚨 本周新逾期`);
    data.newOverdueDecisions.forEach(decision => {
      const owner = users.find(u => u.id === decision.ownerId);
      const daysOverdue = Math.floor((Date.now() - new Date(decision.deadline).getTime()) / (1000 * 60 * 60 * 24));
      lines.push(`- **${decision.title}** (负责人: ${owner?.name}, 逾期 ${daysOverdue} 天)`);
      if (includeOverdueDetails) {
        lines.push(`  结论: ${decision.conclusion}`);
      }
    });
    lines.push('');
  }

  if (sections.allOverdue && data.allOverdueDecisions.length > 0) {
    lines.push(`### ⚠️ 仍未处理的历史逾期`);
    data.allOverdueDecisions.forEach(decision => {
      const owner = users.find(u => u.id === decision.ownerId);
      const daysOverdue = Math.floor((Date.now() - new Date(decision.deadline).getTime()) / (1000 * 60 * 60 * 24));
      lines.push(`- **${decision.title}** (负责人: ${owner?.name}, 逾期 ${daysOverdue} 天)`);
      if (includeOverdueDetails) {
        lines.push(`  结论: ${decision.conclusion}`);
      }
    });
    lines.push('');
  }

  const hasAny =
    (sections.posts && data.posts.length > 0) ||
    (sections.topics && data.topics.length > 0) ||
    (sections.decisions && data.decisions.length > 0) ||
    (sections.newOverdue && data.newOverdueDecisions.length > 0) ||
    (sections.allOverdue && data.allOverdueDecisions.length > 0);
  if (!hasAny) {
    lines.push(`*${isOwnerGroup ? '该负责人本周暂无更新' : '本周该项目暂无更新'}*`);
    lines.push('');
  }
};

export const buildExportMarkdown = (
  report: WeeklyReport,
  users: User[],
  template?: WeeklyReportTemplate | null
): string => {
  const lines: string[] = [];
  const sections = template?.sections || {
    topPicks: true, posts: true, topics: true, decisions: true,
    newOverdue: true, allOverdue: true, overview: true,
  };
  const includeOverdueDetails = template?.includeOverdueDetails ?? true;
  const groupBy = template?.groupBy || 'project';

  lines.push(`# 周报 ${report.weekRange}`);
  lines.push('');

  if (sections.topPicks && report.topPicks.length > 0) {
    lines.push(`## ⭐ 本周重要结论`);
    lines.push('');
    report.topPicks.forEach(pick => {
      lines.push(`### ${pick.title}`);
      lines.push(`- **项目**：${pick.project}`);
      lines.push(`- **摘要**：${pick.summary}`);
      lines.push('');
    });
  }

  if (groupBy === 'owner') {
    Object.entries(report.ownerGroups).forEach(([ownerId, data]) => {
      const owner = users.find(u => u.id === ownerId);
      lines.push(`## ${owner?.name || '未知'}`);
      lines.push('');
      renderDataSection(lines, data, users, sections, includeOverdueDetails, true);
    });
  } else {
    Object.entries(report.projects).forEach(([projectName, data]) => {
      lines.push(`## ${projectName}`);
      lines.push('');
      renderDataSection(lines, data, users, sections, includeOverdueDetails, false);
    });
  }

  if (sections.overview) {
    lines.push(`## 本周数据概览`);
    lines.push('');
    lines.push(`| 指标 | 数量 |`);
    lines.push(`|------|------|`);
    lines.push(`| 新动态 | ${report.totalPosts} |`);
    lines.push(`| 新议题 | ${report.newTopics} |`);
    lines.push(`| 已决议 | ${report.resolvedTopics} |`);
    lines.push(`| 逾期决策 | ${report.totalOverdue} |`);
    lines.push('');
  }

  return lines.join('\n');
};

export const buildProjectRetrospectiveMarkdown = (
  retrospective: ProjectRetrospective,
  users: User[]
): string => {
  const lines: string[] = [];
  const start = new Date(retrospective.duration.startDate).toLocaleDateString('zh-CN');
  const end = new Date(retrospective.duration.endDate).toLocaleDateString('zh-CN');

  lines.push(`# 项目复盘：${retrospective.project}`);
  lines.push('');
  lines.push(`**时间范围**：${start} - ${end}（共 ${retrospective.duration.totalDays} 天）`);
  lines.push('');

  lines.push(`## 整体洞察`);
  lines.push('');
  retrospective.overallInsights.forEach(insight => {
    lines.push(`- ${insight}`);
  });
  lines.push('');

  lines.push(`## 讨论阶段`);
  lines.push('');
  lines.push(`- **议题总数**：${retrospective.phaseSummary.discussionPhase.topicCount}`);
  lines.push(`- **进行中**：${retrospective.phaseSummary.discussionPhase.activeTopics.length}`);
  lines.push(`- **已决议**：${retrospective.phaseSummary.discussionPhase.resolvedTopics.length}`);
  lines.push(`- **停滞**：${retrospective.phaseSummary.discussionPhase.stagnantTopics.length}`);
  lines.push('');

  if (retrospective.phaseSummary.discussionPhase.topDiscussedTopics.length > 0) {
    lines.push(`### 讨论最活跃的议题`);
    lines.push('');
    retrospective.phaseSummary.discussionPhase.topDiscussedTopics.forEach(({ topic, commentCount }, idx) => {
      lines.push(`${idx + 1}. **${topic.title}**（${commentCount} 条讨论）`);
    });
    lines.push('');
  }

  lines.push(`## 投票阶段`);
  lines.push('');
  lines.push(`- **总投票数**：${retrospective.phaseSummary.votingPhase.totalVotes}`);
  lines.push(`- **全票通过**：${retrospective.phaseSummary.votingPhase.unanimousVotes.length} 次`);
  lines.push(`- **接近票数**：${retrospective.phaseSummary.votingPhase.closeVotes.length} 次`);
  lines.push('');

  if (retrospective.phaseSummary.votingPhase.voteImpacts.length > 0) {
    lines.push(`### 影响决策的关键投票`);
    lines.push('');
    retrospective.phaseSummary.votingPhase.voteImpacts.forEach(vote => {
      if (vote.totalVotes === 0) return;
      const voterNames = vote.keyVoters
        .map(vid => users.find(u => u.id === vid)?.name || '未知')
        .join('、');
      lines.push(`- **${vote.topicTitle}**`);
      lines.push(`  - 胜出选项：${vote.winningOptionText}（${vote.winningVotes}/${vote.totalVotes} 票）`);
      lines.push(`  - 票数差距：${vote.margin}`);
      if (voterNames) lines.push(`  - 关键投票者：${voterNames}`);
      if (vote.ledToDecision && vote.decisionTitle) {
        lines.push(`  - 形成决策：${vote.decisionTitle}`);
      }
    });
    lines.push('');
  }

  lines.push(`## 执行阶段`);
  lines.push('');
  const exec = retrospective.phaseSummary.executionPhase;
  lines.push(`- **决策总数**：${exec.decisionCount}`);
  lines.push(`- **已完成**：${exec.completedCount}`);
  lines.push(`- **进行中**：${exec.inProgressCount}`);
  lines.push(`- **待开始**：${exec.pendingCount}`);
  lines.push(`- **已逾期**：${exec.overdueCount}`);
  if (exec.avgDaysToComplete !== null) {
    lines.push(`- **平均完成周期**：约 ${Math.round(exec.avgDaysToComplete)} 天`);
  }
  lines.push('');

  if (exec.ownerChanges.length > 0) {
    lines.push(`### 负责人交接记录`);
    lines.push('');
    exec.ownerChanges.forEach(change => {
      const prev = users.find(u => u.id === change.previousOwnerId);
      const next = users.find(u => u.id === change.newOwnerId);
      const date = new Date(change.changedAt).toLocaleDateString('zh-CN');
      lines.push(`- **[${date}]** ${prev?.name} → ${next?.name}`);
      lines.push(`  - 交接后状态：${change.finalStatus}`);
      if (change.daysToCompleteAfterChange !== null) {
        lines.push(`  - 交接后完成耗时：${change.daysToCompleteAfterChange} 天`);
      }
      if (change.becameOverdueAfterChange) {
        lines.push(`  - ⚠️ 交接后发生逾期`);
      }
    });
    lines.push('');
  }

  if (exec.slowProgressOwnerChanges.length > 0) {
    lines.push(`### ⚠️ 交接后进度变慢的情况`);
    lines.push('');
    exec.slowProgressOwnerChanges.forEach(change => {
      const prev = users.find(u => u.id === change.previousOwnerId);
      const next = users.find(u => u.id === change.newOwnerId);
      const date = new Date(change.changedAt).toLocaleDateString('zh-CN');
      lines.push(`- **[${date}]** ${prev?.name} → ${next?.name}`);
      if (change.becameOverdueAfterChange) {
        lines.push(`  - 原因：交接后项目逾期`);
      } else if (change.daysToCompleteAfterChange && change.daysToCompleteAfterChange > 14) {
        lines.push(`  - 原因：交接后耗时 ${change.daysToCompleteAfterChange} 天（>14 天）`);
      }
    });
    lines.push('');
  }

  if (retrospective.keyMilestones.length > 0) {
    lines.push(`## 关键里程碑`);
    lines.push('');
    retrospective.keyMilestones.forEach(event => {
      const date = new Date(event.date).toLocaleDateString('zh-CN');
      const user = event.userId ? users.find(u => u.id === event.userId)?.name : null;
      lines.push(`- **[${date}] ${event.title}**`);
      if (user) lines.push(`  - 操作人：${user}`);
      lines.push(`  - ${event.content}`);
    });
    lines.push('');
  }

  if (retrospective.actionItems.length > 0) {
    lines.push(`## 🔧 行动项`);
    lines.push('');

    const risks = retrospective.actionItems.filter(a => a.type === 'risk');
    const followups = retrospective.actionItems.filter(a => a.type === 'followup');
    const suggestions = retrospective.actionItems.filter(a => a.type === 'suggestion');

    if (risks.length > 0) {
      lines.push(`### ⚠️ 风险项`);
      lines.push('');
      risks.forEach(item => {
        const owner = item.suggestedOwnerId ? users.find(u => u.id === item.suggestedOwnerId) : null;
        lines.push(`- **[${item.priority === 'high' ? '高' : item.priority === 'medium' ? '中' : '低'}] ${item.title}**`);
        lines.push(`  - ${item.description}`);
        if (owner) lines.push(`  - 建议负责人：${owner.name}`);
        lines.push(`  - 关联：${item.relatedType === 'decision' ? '决策' : '议题'}「${item.relatedTitle}」`);
      });
      lines.push('');
    }

    if (followups.length > 0) {
      lines.push(`### 📋 待跟进事项`);
      lines.push('');
      followups.forEach(item => {
        const owner = item.suggestedOwnerId ? users.find(u => u.id === item.suggestedOwnerId) : null;
        lines.push(`- **[${item.priority === 'high' ? '高' : item.priority === 'medium' ? '中' : '低'}] ${item.title}**`);
        lines.push(`  - ${item.description}`);
        if (owner) lines.push(`  - 建议负责人：${owner.name}`);
        lines.push(`  - 关联：${item.relatedType === 'decision' ? '决策' : '议题'}「${item.relatedTitle}」`);
      });
      lines.push('');
    }

    if (suggestions.length > 0) {
      lines.push(`### 💡 改进建议`);
      lines.push('');
      suggestions.forEach(item => {
        const owner = item.suggestedOwnerId ? users.find(u => u.id === item.suggestedOwnerId) : null;
        lines.push(`- **${item.title}**`);
        lines.push(`  - ${item.description}`);
        if (owner) lines.push(`  - 建议负责人：${owner.name}`);
      });
      lines.push('');
    }
  }

  if (retrospective.participants.length > 0) {
    lines.push(`## 参与人员统计`);
    lines.push('');
    lines.push(`| 成员 | 动态数 | 议题数 | 投票数 | 负责决策 | 评论数 |`);
    lines.push(`|------|--------|--------|--------|----------|--------|`);
    retrospective.participants.forEach(p => {
      const user = users.find(u => u.id === p.userId);
      lines.push(`| ${user?.name || '未知'} | ${p.postCount} | ${p.topicCount} | ${p.voteCount} | ${p.decisionCount} | ${p.commentCount} |`);
    });
    lines.push('');
  }

  return lines.join('\n');
};
