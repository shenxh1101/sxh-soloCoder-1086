import type { Decision, Post, WeeklyReport } from '../shared/types';
import { getWeekRange } from './dateUtils';

export const generateWeeklyReport = (
  decisions: Decision[],
  posts: Post[],
  topicsCreated: number,
  topicsResolved: number
): WeeklyReport => {
  const { start, end } = getWeekRange();

  const weekStart = start.toISOString();
  const weekEnd = end.toISOString();

  const weekDecisions = decisions.filter(d => {
    const date = new Date(d.createdAt);
    return date >= start && date <= end;
  });

  const weekPosts = posts.filter(p => {
    const date = new Date(p.createdAt);
    return date >= start && date <= end;
  });

  const projectSummary: Record<string, { posts: number; decisions: number }> = {};
  
  weekPosts.forEach(p => {
    if (!projectSummary[p.project]) {
      projectSummary[p.project] = { posts: 0, decisions: 0 };
    }
    projectSummary[p.project].posts++;
  });

  weekDecisions.forEach(d => {
    if (!projectSummary[d.project]) {
      projectSummary[d.project] = { posts: 0, decisions: 0 };
    }
    projectSummary[d.project].decisions++;
  });

  const highlights = weekDecisions
    .filter(d => d.isFavorite)
    .map(d => `· ${d.title}`);

  const summary = buildSummary(
    weekPosts.length,
    weekDecisions.length,
    topicsCreated,
    topicsResolved,
    projectSummary,
    highlights
  );

  return {
    weekStart,
    weekEnd,
    decisions: weekDecisions,
    posts: weekPosts,
    topicsCreated,
    topicsResolved,
    summary,
  };
};

const buildSummary = (
  postCount: number,
  decisionCount: number,
  topicsCreated: number,
  topicsResolved: number,
  projectSummary: Record<string, { posts: number; decisions: number }>,
  highlights: string[]
): string => {
  const lines: string[] = [];

  lines.push(`## 本周概览`);
  lines.push(``);
  lines.push(`- **发布动态**: ${postCount} 条`);
  lines.push(`- **形成决策**: ${decisionCount} 项`);
  lines.push(`- **新提议题**: ${topicsCreated} 个`);
  lines.push(`- **已决议题**: ${topicsResolved} 个`);
  lines.push(``);

  if (highlights.length > 0) {
    lines.push(`## 重要决策`);
    lines.push(``);
    lines.push(...highlights);
    lines.push(``);
  }

  if (Object.keys(projectSummary).length > 0) {
    lines.push(`## 项目维度`);
    lines.push(``);
    Object.entries(projectSummary).forEach(([project, data]) => {
      lines.push(`- **${project}**: ${data.posts} 条动态, ${data.decisions} 项决策`);
    });
    lines.push(``);
  }

  if (decisionCount > 0) {
    lines.push(`## 待跟进事项`);
    lines.push(``);
    lines.push(`请各负责人关注决策执行进度，确保在截止日期前完成。`);
  }

  return lines.join('\n');
};
