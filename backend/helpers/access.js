const { query } = require('../config/database');

/** 负责人或协作者均可访问项目数据 */
async function canAccessProject(projectId, userId) {
  if (projectId == null || projectId === '') return false;
  const [rows] = await query(
    `SELECT p.id FROM projects p
     WHERE p.id = ?
     AND (p.user_id = ? OR EXISTS (
       SELECT 1 FROM project_users pu WHERE pu.project_id = p.id AND pu.user_id = ?
     ))`,
    [projectId, userId, userId]
  );
  return rows.length > 0;
}

/** 仅创建人（负责人） */
async function ownsProject(projectId, userId) {
  if (projectId == null || projectId === '') return false;
  const [rows] = await query('SELECT id FROM projects WHERE id = ? AND user_id = ?', [
    projectId,
    userId
  ]);
  return rows.length > 0;
}

async function getProjectOwnerId(projectId) {
  const [rows] = await query('SELECT user_id FROM projects WHERE id = ?', [projectId]);
  return rows.length ? rows[0].user_id : null;
}

async function memberOwned(memberId, userId) {
  const [rows] = await query('SELECT id FROM members WHERE id = ? AND user_id = ?', [memberId, userId]);
  return rows.length > 0;
}

/** 可看群聊：创建者，或关联项目且对项目有访问权 */
async function groupAccessible(groupId, userId) {
  const [rows] = await query('SELECT id, user_id, project_id FROM groups_chat WHERE id = ?', [groupId]);
  if (!rows.length) return false;
  const g = rows[0];
  if (Number(g.user_id) === Number(userId)) return true;
  if (g.project_id && (await canAccessProject(g.project_id, userId))) return true;
  return false;
}

/** 可改/删群聊：创建者，或关联项目的负责人 */
async function canManageGroup(groupId, userId) {
  const [rows] = await query('SELECT user_id, project_id FROM groups_chat WHERE id = ?', [groupId]);
  if (!rows.length) return false;
  const g = rows[0];
  if (Number(g.user_id) === Number(userId)) return true;
  if (g.project_id && (await ownsProject(g.project_id, userId))) return true;
  return false;
}

async function timelineRecordAccessible(recordId, userId) {
  const [rows] = await query('SELECT project_id, group_id FROM timeline_records WHERE id = ?', [recordId]);
  if (!rows.length) return false;
  const { project_id, group_id } = rows[0];
  if (project_id && (await canAccessProject(project_id, userId))) return true;
  if (group_id && (await groupAccessible(group_id, userId))) return true;
  return false;
}

function accessProjectExistsSql(aliasPi) {
  return `EXISTS (
    SELECT 1 FROM projects p2 WHERE p2.id = ${aliasPi}
    AND (p2.user_id = ? OR EXISTS (
      SELECT 1 FROM project_users pu2 WHERE pu2.project_id = p2.id AND pu2.user_id = ?
    ))
  )`;
}

async function issueOwned(issueId, userId) {
  const [rows] = await query(
    `SELECT pi.id FROM project_issues pi
     WHERE pi.id = ? AND ${accessProjectExistsSql('pi.project_id')}`,
    [issueId, userId, userId]
  );
  return rows.length > 0;
}

async function projectDataOwned(dataId, userId) {
  const [rows] = await query(
    `SELECT pd.id FROM project_data pd
     WHERE pd.id = ? AND ${accessProjectExistsSql('pd.project_id')}`,
    [dataId, userId, userId]
  );
  return rows.length > 0;
}

async function projectFileOwned(fileId, userId) {
  const [rows] = await query(
    `SELECT pf.id FROM project_files pf
     WHERE pf.id = ? AND ${accessProjectExistsSql('pf.project_id')}`,
    [fileId, userId, userId]
  );
  return rows.length > 0;
}

async function projectPlanOwned(planId, userId) {
  const [rows] = await query(
    `SELECT pp.id FROM project_plan pp
     WHERE pp.id = ? AND ${accessProjectExistsSql('pp.project_id')}`,
    [planId, userId, userId]
  );
  return rows.length > 0;
}

async function projectActivityOwned(activityId, userId) {
  const [rows] = await query(
    `SELECT pa.id FROM project_activities pa
     WHERE pa.id = ? AND ${accessProjectExistsSql('pa.project_id')}`,
    [activityId, userId, userId]
  );
  return rows.length > 0;
}

async function todoOwned(todoId, userId) {
  const [rows] = await query(
    `SELECT t.id FROM todos t
     WHERE t.id = ? AND ${accessProjectExistsSql('t.project_id')}`,
    [todoId, userId, userId]
  );
  return rows.length > 0;
}

async function attachmentAccessible(attachmentId, userId) {
  const [rows] = await query(
    'SELECT record_id, record_type FROM attachments WHERE id = ?',
    [attachmentId]
  );
  if (!rows.length) return false;
  const { record_id, record_type } = rows[0];
  if (record_type === 'issue') return issueOwned(record_id, userId);
  if (record_type === 'timeline') return timelineRecordAccessible(record_id, userId);
  return false;
}

/** 兼容旧名：等同 canAccessProject */
const projectOwned = canAccessProject;

module.exports = {
  canAccessProject,
  ownsProject,
  getProjectOwnerId,
  projectOwned,
  memberOwned,
  groupAccessible,
  canManageGroup,
  timelineRecordAccessible,
  issueOwned,
  projectDataOwned,
  projectFileOwned,
  projectPlanOwned,
  projectActivityOwned,
  todoOwned,
  attachmentAccessible
};
