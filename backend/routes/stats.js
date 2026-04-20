const express = require('express');
const router = express.Router();
const { query } = require('../config/database');

function accessibleProjectsCondition(alias) {
  return `(
    ${alias}.user_id = ? OR EXISTS (
      SELECT 1 FROM project_users pu WHERE pu.project_id = ${alias}.id AND pu.user_id = ?
    )
  )`;
}

router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const uid2 = [userId, userId];

    const [projectCount] = await query(
      `SELECT COUNT(*) as count FROM projects p WHERE ${accessibleProjectsCondition('p')}`,
      uid2
    );
    const [memberCount] = await query(
      'SELECT COUNT(*) as count FROM members WHERE user_id = ?',
      [userId]
    );
    const [planCount] = await query(
      `SELECT COUNT(*) as count FROM project_plan pp
       INNER JOIN projects p ON pp.project_id = p.id
       WHERE ${accessibleProjectsCondition('p')}`,
      uid2
    );
    const [fileCount] = await query(
      `SELECT COUNT(*) as count FROM project_files pf
       INNER JOIN projects p ON pf.project_id = p.id
       WHERE ${accessibleProjectsCondition('p')}`,
      uid2
    );
    const [dataCount] = await query(
      `SELECT COUNT(*) as count FROM project_data pd
       INNER JOIN projects p ON pd.project_id = p.id
       WHERE ${accessibleProjectsCondition('p')}`,
      uid2
    );

    const [statusStats] = await query(
      `SELECT p.status as status, COUNT(*) as count FROM projects p WHERE ${accessibleProjectsCondition(
        'p'
      )} GROUP BY p.status`,
      uid2
    );

    const [taskStats] = await query(
      `SELECT pp.completion_status as completion_status, COUNT(*) as count
       FROM project_plan pp
       INNER JOIN projects p ON pp.project_id = p.id
       WHERE ${accessibleProjectsCondition('p')}
       GROUP BY pp.completion_status`,
      uid2
    );

    const [fileTypeStats] = await query(
      `SELECT pf.file_type as file_type, COUNT(*) as count
       FROM project_files pf
       INNER JOIN projects p ON pf.project_id = p.id
       WHERE ${accessibleProjectsCondition('p')}
       GROUP BY pf.file_type`,
      uid2
    );

    const [memberProjectStats] = await query(
      `
      SELECT m.name, COUNT(p.id) as project_count
      FROM members m
      LEFT JOIN project_members pm ON m.id = pm.member_id
      LEFT JOIN projects p ON pm.project_id = p.id AND ${accessibleProjectsCondition('p')}
      WHERE m.user_id = ?
      GROUP BY m.id, m.name
    `,
      [...uid2, userId]
    );

    const [projectPlanStats] = await query(
      `
      SELECT p.name as project_name, COUNT(pp.id) as task_count,
             SUM(CASE WHEN pp.completion_status = '已完成' THEN 1 ELSE 0 END) as completed_count,
             SUM(CASE WHEN pp.completion_status = '进行中' THEN 1 ELSE 0 END) as in_progress_count,
             SUM(CASE WHEN pp.completion_status = '未开始' THEN 1 ELSE 0 END) as not_started_count
      FROM projects p
      LEFT JOIN project_plan pp ON p.id = pp.project_id
      WHERE ${accessibleProjectsCondition('p')}
      GROUP BY p.id, p.name
    `,
      uid2
    );

    // ----------------------------
    // 进度/健康度/成本/质量交付增强统计
    // ----------------------------
    const [taskDailySeriesRows] = await query(
      `
      SELECT
        DATE(pp.created_at) as day,
        COUNT(*) as total,
        SUM(CASE WHEN pp.completion_status = '已完成' THEN 1 ELSE 0 END) as completed
      FROM project_plan pp
      INNER JOIN projects p ON pp.project_id = p.id
      WHERE ${accessibleProjectsCondition('p')}
        AND pp.created_at >= CURRENT_DATE - INTERVAL '13 days'
        AND pp.created_at < CURRENT_DATE + INTERVAL '1 day'
      GROUP BY DATE(pp.created_at)
      ORDER BY day ASC
    `,
      uid2
    );

    const [overdueDelayRows] = await query(
      `
      SELECT
        CASE
          WHEN CURRENT_DATE - pp.planned_end_date <= 0 THEN '<=0'
          WHEN CURRENT_DATE - pp.planned_end_date BETWEEN 1 AND 3 THEN '1-3'
          WHEN CURRENT_DATE - pp.planned_end_date BETWEEN 4 AND 7 THEN '4-7'
          WHEN CURRENT_DATE - pp.planned_end_date BETWEEN 8 AND 14 THEN '8-14'
          ELSE '>14'
        END as delay_bucket,
        COUNT(*) as count
      FROM project_plan pp
      INNER JOIN projects p ON pp.project_id = p.id
      WHERE ${accessibleProjectsCondition('p')}
        AND pp.planned_end_date IS NOT NULL
        AND pp.completion_status != '已完成'
      GROUP BY delay_bucket
    `,
      uid2
    );

    const [riskProjectCountRows] = await query(
      `
      SELECT COUNT(DISTINCT p.id) as riskProjectCount
      FROM projects p
      WHERE ${accessibleProjectsCondition('p')}
        AND EXISTS (
          SELECT 1
          FROM project_plan pp
          WHERE pp.project_id = p.id
            AND pp.completion_status != '已完成'
            AND pp.planned_end_date IS NOT NULL
            AND pp.planned_end_date < CURRENT_DATE
        )
    `,
      uid2
    );

    const [stagnationProjectCountRows] = await query(
      `
      SELECT COUNT(DISTINCT p.id) as stagnationProjectCount
      FROM projects p
      WHERE ${accessibleProjectsCondition('p')}
        AND EXISTS (
          SELECT 1
          FROM project_plan pp
          WHERE pp.project_id = p.id
            AND pp.completion_status = '未开始'
            AND pp.planned_end_date IS NOT NULL
            AND pp.planned_end_date < CURRENT_DATE
        )
    `,
      uid2
    );

    const [activeProjectCountRows] = await query(
      `
      SELECT COUNT(DISTINCT p.id) as activeProjectCount
      FROM projects p
      WHERE ${accessibleProjectsCondition('p')}
        AND EXISTS (
          SELECT 1
          FROM project_activities a
          WHERE a.project_id = p.id
            AND a.created_at >= CURRENT_DATE - INTERVAL '6 days'
        )
    `,
      uid2
    );

    const [responsibleLoadRows] = await query(
      `
      SELECT
        COALESCE(pp.responsible_person, '未指定') as responsible_person,
        SUM(CASE WHEN pp.completion_status = '未开始' THEN 1 ELSE 0 END) as not_started_count,
        SUM(CASE WHEN pp.completion_status = '进行中' THEN 1 ELSE 0 END) as in_progress_count,
        SUM(CASE WHEN pp.completion_status = '已完成' THEN 1 ELSE 0 END) as completed_count,
        SUM(COALESCE(pp.estimated_hours, 0)) as estimated_hours_total,
        SUM(
          CASE WHEN pp.completion_status != '已完成'
            THEN COALESCE(pp.estimated_hours, 0)
            ELSE 0
          END
        ) as estimated_hours_remaining,
        SUM(
          CASE WHEN pp.completion_status != '已完成'
            AND pp.planned_end_date IS NOT NULL
            AND pp.planned_end_date < CURRENT_DATE
            THEN 1
            ELSE 0
          END
        ) as overdue_count
      FROM project_plan pp
      INNER JOIN projects p ON pp.project_id = p.id
      WHERE ${accessibleProjectsCondition('p')}
      GROUP BY COALESCE(pp.responsible_person, '未指定')
      ORDER BY estimated_hours_remaining DESC, not_started_count DESC
      LIMIT 8
    `,
      uid2
    );

    const [effortSummaryRows] = await query(
      `
      SELECT
        SUM(COALESCE(pp.estimated_hours, 0)) as totalEstimatedHours,
        SUM(CASE WHEN pp.completion_status = '已完成' THEN COALESCE(pp.estimated_hours, 0) ELSE 0 END) as completedEstimatedHours
      FROM project_plan pp
      INNER JOIN projects p ON pp.project_id = p.id
      WHERE ${accessibleProjectsCondition('p')}
    `,
      uid2
    );

    const effortSummary = effortSummaryRows[0] || { totalEstimatedHours: 0, completedEstimatedHours: 0 };
    const totalEstimatedHours = Number(effortSummary.totalEstimatedHours || 0);
    const completedEstimatedHours = Number(effortSummary.completedEstimatedHours || 0);
    const remainingEstimatedHours = Math.max(0, totalEstimatedHours - completedEstimatedHours);
    const completionRate = totalEstimatedHours > 0 ? (completedEstimatedHours / totalEstimatedHours) * 100 : 0;

    const [effortByPhaseRows] = await query(
      `
      SELECT
        pp.phase as phase,
        SUM(COALESCE(pp.estimated_hours, 0)) as estimatedHours,
        SUM(CASE WHEN pp.completion_status = '已完成' THEN COALESCE(pp.estimated_hours, 0) ELSE 0 END) as completedEstimatedHours
      FROM project_plan pp
      INNER JOIN projects p ON pp.project_id = p.id
      WHERE ${accessibleProjectsCondition('p')}
      GROUP BY pp.phase
      ORDER BY estimatedHours DESC
    `,
      uid2
    );

    const [issueQualitySummaryRows] = await query(
      `
      SELECT
        COUNT(*) as totalIssueCount,
        SUM(CASE WHEN pj.is_resolved = true THEN 1 ELSE 0 END) as resolvedCount,
        SUM(CASE WHEN pj.is_resolved = false THEN 1 ELSE 0 END) as openIssueCount,
        SUM(
          CASE
            WHEN pj.is_resolved = false
              AND pj.propose_date IS NOT NULL
              AND pj.propose_date < CURRENT_DATE
            THEN 1
            ELSE 0
          END
        ) as overdueIssueCount
      FROM project_issues pj
      INNER JOIN projects p ON pj.project_id = p.id
      WHERE ${accessibleProjectsCondition('p')}
    `,
      uid2
    );

    const issueQualitySummary = issueQualitySummaryRows[0] || {
      totalIssueCount: 0,
      resolvedCount: 0,
      openIssueCount: 0,
      overdueIssueCount: 0
    };
    const totalIssueCount = Number(issueQualitySummary.totalIssueCount || 0);
    const resolvedCount = Number(issueQualitySummary.resolvedCount || 0);
    const openIssueCount = Number(issueQualitySummary.openIssueCount || 0);
    const overdueIssueCount = Number(issueQualitySummary.overdueIssueCount || 0);
    const resolvedRate = totalIssueCount > 0 ? (resolvedCount / totalIssueCount) * 100 : 0;

    const [issueStatusStatsRows] = await query(
      `
      SELECT
        CASE WHEN pj.is_resolved = true THEN '已解决' ELSE '未解决' END as status,
        COUNT(*) as count
      FROM project_issues pj
      INNER JOIN projects p ON pj.project_id = p.id
      WHERE ${accessibleProjectsCondition('p')}
      GROUP BY pj.is_resolved
    `,
      uid2
    );

    res.json({
      projectCount: projectCount[0].count,
      memberCount: memberCount[0].count,
      planCount: planCount[0].count,
      fileCount: fileCount[0].count,
      dataCount: dataCount[0].count,
      statusStats,
      taskStats,
      fileTypeStats,
      memberProjectStats,
      projectPlanStats,

      // 新增指标
      taskDailySeries: taskDailySeriesRows,
      overdueDelayDistribution: overdueDelayRows,
      projectHealthStats: {
        totalProjectCount: projectCount[0].count,
        riskProjectCount: Number(riskProjectCountRows[0]?.riskProjectCount || 0),
        stagnationProjectCount: Number(stagnationProjectCountRows[0]?.stagnationProjectCount || 0),
        activeProjectCount: Number(activeProjectCountRows[0]?.activeProjectCount || 0)
      },
      responsibleLoadStats: responsibleLoadRows,
      effortStats: {
        totalEstimatedHours,
        completedEstimatedHours,
        remainingEstimatedHours,
        completionRate
      },
      effortByPhase: effortByPhaseRows,
      issueQualityStats: {
        totalIssueCount,
        resolvedCount,
        openIssueCount,
        overdueIssueCount,
        resolvedRate,
        issueStatusStats: issueStatusStatsRows
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
