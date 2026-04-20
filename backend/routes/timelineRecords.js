const express = require('express');
const router = express.Router();
const { query, getConnection } = require('../config/database');
const { projectOwned, memberOwned, timelineRecordAccessible, groupAccessible } = require('../helpers/access');

async function memberAllowedForRecord(connection, memberId, projectIdNum, groupIdNum, userId) {
  const mid = parseInt(memberId, 10);
  if (Number.isNaN(mid)) return false;

  // 优先按项目校验：成员必须已在该项目成员列表中
  if (projectIdNum) {
    const [rows] = await connection.query(
      'SELECT 1 FROM project_members WHERE project_id = ? AND member_id = ? LIMIT 1',
      [projectIdNum, mid]
    );
    return rows.length > 0;
  }

  // 仅关联群聊时：若群聊关联项目，按该项目成员校验；否则按群成员校验
  if (groupIdNum) {
    const [groupRows] = await connection.query('SELECT project_id FROM groups_chat WHERE id = ? LIMIT 1', [groupIdNum]);
    if (!groupRows.length) return false;
    const linkedProjectId = groupRows[0].project_id ? parseInt(groupRows[0].project_id, 10) : null;
    if (linkedProjectId) {
      const [rows] = await connection.query(
        'SELECT 1 FROM project_members WHERE project_id = ? AND member_id = ? LIMIT 1',
        [linkedProjectId, mid]
      );
      return rows.length > 0;
    }
    const [groupMemberRows] = await connection.query(
      'SELECT 1 FROM group_members WHERE group_id = ? AND member_id = ? LIMIT 1',
      [groupIdNum, mid]
    );
    return groupMemberRows.length > 0;
  }

  // 兜底：至少是当前用户自己通讯录里的成员
  return memberOwned(mid, userId);
}

const SCOPE_WHERE = `(
  (tr.project_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM projects p WHERE p.id = tr.project_id
    AND (p.user_id = ? OR EXISTS (SELECT 1 FROM project_users pu WHERE pu.project_id = p.id AND pu.user_id = ?))
  ))
  OR
  (tr.group_id IS NOT NULL AND (
    EXISTS (SELECT 1 FROM groups_chat g WHERE g.id = tr.group_id AND g.user_id = ?)
    OR EXISTS (
      SELECT 1 FROM groups_chat g
      INNER JOIN projects px ON g.project_id = px.id
      WHERE g.id = tr.group_id AND g.project_id IS NOT NULL
      AND (px.user_id = ? OR EXISTS (SELECT 1 FROM project_users pu2 WHERE pu2.project_id = px.id AND pu2.user_id = ?))
    )
  ))
)`;

router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const [rows] = await query(
      `SELECT tr.*, 
              p.name as project_name,
              gc.name as group_name
       FROM timeline_records tr
       LEFT JOIN projects p ON tr.project_id = p.id
       LEFT JOIN groups_chat gc ON tr.group_id = gc.id
       WHERE ${SCOPE_WHERE}
       ORDER BY tr.created_at DESC`,
      [userId, userId, userId, userId, userId]
    );

    const processedRows = rows.map((row) => ({
      ...row,
      project_id: row.project_id ? parseInt(row.project_id, 10) : null,
      group_id: row.group_id ? parseInt(row.group_id, 10) : null
    }));

    for (const record of processedRows) {
      const [members] = await query(
        `SELECT m.* FROM members m 
         INNER JOIN record_people rp ON m.id = rp.member_id 
         WHERE rp.record_id = ?`,
        [record.id]
      );
      record.members = members;

      const [attachments] = await query(
        "SELECT id, record_id, file_name, file_type, created_at FROM attachments WHERE record_id = ? AND record_type = 'timeline'",
        [record.id]
      );
      record.attachments = attachments;
    }

    res.json(processedRows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/project/:projectId', async (req, res) => {
  try {
    const userId = req.user.id;
    const projectId = parseInt(req.params.projectId, 10);
    if (!(await projectOwned(projectId, userId))) {
      return res.status(404).json({ error: 'Project not found' });
    }
    const [rows] = await query(
      `SELECT tr.*, 
              p.name as project_name,
              gc.name as group_name
       FROM timeline_records tr
       LEFT JOIN projects p ON tr.project_id = p.id
       LEFT JOIN groups_chat gc ON tr.group_id = gc.id
       WHERE tr.project_id = ?
       ORDER BY tr.created_at DESC`,
      [projectId]
    );

    const processedRows = rows.map((row) => ({
      ...row,
      project_id: row.project_id ? parseInt(row.project_id, 10) : null,
      group_id: row.group_id ? parseInt(row.group_id, 10) : null
    }));

    for (const record of processedRows) {
      const [members] = await query(
        `SELECT m.* FROM members m 
         INNER JOIN record_people rp ON m.id = rp.member_id 
         WHERE rp.record_id = ?`,
        [record.id]
      );
      record.members = members;

      const [attachments] = await query(
        "SELECT id, record_id, file_name, file_type, created_at FROM attachments WHERE record_id = ? AND record_type = 'timeline'",
        [record.id]
      );
      record.attachments = attachments;
    }

    res.json(processedRows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const id = parseInt(req.params.id, 10);
    if (!(await timelineRecordAccessible(id, userId))) {
      return res.status(404).json({ error: 'Record not found' });
    }

    const [rows] = await query(
      `SELECT tr.*, 
              p.name as project_name,
              gc.name as group_name
       FROM timeline_records tr
       LEFT JOIN projects p ON tr.project_id = p.id
       LEFT JOIN groups_chat gc ON tr.group_id = gc.id
       WHERE tr.id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Record not found' });
    }

    const record = rows[0];

    const [members] = await query(
      `SELECT m.* FROM members m 
       INNER JOIN record_people rp ON m.id = rp.member_id 
       WHERE rp.record_id = ?`,
      [record.id]
    );
    record.members = members;

    const [attachments] = await query(
      "SELECT * FROM attachments WHERE record_id = ? AND record_type = 'timeline'",
      [record.id]
    );
    record.attachments = attachments;

    res.json(record);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  const connection = await getConnection();
  try {
    const userId = req.user.id;
    await connection.beginTransaction();

    const { title, content, event_time, project_id, group_id, member_ids } = req.body;

    const projectIdNum = project_id ? parseInt(project_id, 10) : null;
    const groupIdNum = group_id ? parseInt(group_id, 10) : null;

    if (!projectIdNum && !groupIdNum) {
      await connection.rollback();
      return res.status(400).json({ error: '请关联项目或群聊' });
    }
    if (projectIdNum && !(await projectOwned(projectIdNum, userId))) {
      await connection.rollback();
      return res.status(400).json({ error: '无效的项目' });
    }
    if (groupIdNum && !(await groupAccessible(groupIdNum, userId))) {
      await connection.rollback();
      return res.status(400).json({ error: '无效的群聊' });
    }

    let formattedEventTime = event_time;

    const [result] = await connection.query(
      'INSERT INTO timeline_records (title, content, event_time, project_id, group_id) VALUES (?, ?, ?, ?, ?) RETURNING id',
      [title, content, formattedEventTime, projectIdNum, groupIdNum]
    );

    const recordId = result[0].id;

    if (member_ids && member_ids.length > 0) {
      for (const memberId of member_ids) {
        const mid = parseInt(memberId, 10);
        if (!(await memberAllowedForRecord(connection, mid, projectIdNum, groupIdNum, userId))) {
          await connection.rollback();
          return res.status(400).json({ error: '无效的人员' });
        }
        await connection.query('INSERT INTO record_people (record_id, member_id) VALUES (?, ?)', [recordId, mid]);
      }
    }

    await connection.commit();

    res.status(201).json({
      id: recordId,
      title,
      content,
      event_time,
      project_id: projectIdNum,
      group_id: groupIdNum
    });
  } catch (error) {
    await connection.rollback();
    res.status(500).json({ error: error.message });
  } finally {
    connection.release();
  }
});

router.put('/:id', async (req, res) => {
  const connection = await getConnection();
  try {
    const userId = req.user.id;
    const recordId = parseInt(req.params.id, 10);
    if (Number.isNaN(recordId)) {
      return res.status(400).json({ error: 'Invalid record ID' });
    }
    if (!(await timelineRecordAccessible(recordId, userId))) {
      return res.status(404).json({ error: 'Record not found' });
    }

    await connection.beginTransaction();

    const { title, content, event_time, project_id, group_id, member_ids, retained_attachment_ids } = req.body;

    if (!title || !event_time) {
      await connection.rollback();
      return res.status(400).json({ error: 'Title and event time are required' });
    }

    const projectIdNum = project_id ? parseInt(project_id, 10) : null;
    const groupIdNum = group_id ? parseInt(group_id, 10) : null;

    if (!projectIdNum && !groupIdNum) {
      await connection.rollback();
      return res.status(400).json({ error: '请关联项目或群聊' });
    }
    if (projectIdNum && !(await projectOwned(projectIdNum, userId))) {
      await connection.rollback();
      return res.status(400).json({ error: '无效的项目' });
    }
    if (groupIdNum && !(await groupAccessible(groupIdNum, userId))) {
      await connection.rollback();
      return res.status(400).json({ error: '无效的群聊' });
    }

    let formattedEventTime = event_time;

    const [updateResult, affectedRows] = await connection.query(
      'UPDATE timeline_records SET title = ?, content = ?, event_time = ?, project_id = ?, group_id = ? WHERE id = ?',
      [title, content, formattedEventTime, projectIdNum, groupIdNum, recordId]
    );

    if (affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'Record not found' });
    }

    await connection.query('DELETE FROM record_people WHERE record_id = ?', [recordId]);
    if (member_ids && member_ids.length > 0) {
      for (const memberId of member_ids) {
        const numMemberId = parseInt(memberId, 10);
        if (!Number.isNaN(numMemberId)) {
          if (!(await memberAllowedForRecord(connection, numMemberId, projectIdNum, groupIdNum, userId))) {
            await connection.rollback();
            return res.status(400).json({ error: '无效的人员' });
          }
          await connection.query('INSERT INTO record_people (record_id, member_id) VALUES (?, ?)', [
            recordId,
            numMemberId
          ]);
        }
      }
    }

    if (retained_attachment_ids && Array.isArray(retained_attachment_ids) && retained_attachment_ids.length > 0) {
      const placeholders = retained_attachment_ids.map(() => '?').join(',');
      await connection.query(
        `DELETE FROM attachments WHERE record_id = ? AND record_type = 'timeline' AND id NOT IN (${placeholders})`,
        [recordId, ...retained_attachment_ids]
      );
    } else {
      await connection.query("DELETE FROM attachments WHERE record_id = ? AND record_type = 'timeline'", [recordId]);
    }

    await connection.commit();

    res.json({ message: 'Record updated successfully' });
  } catch (error) {
    await connection.rollback();
    res.status(500).json({ error: error.message });
  } finally {
    connection.release();
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const recordId = parseInt(req.params.id, 10);
    if (!(await timelineRecordAccessible(recordId, userId))) {
      return res.status(404).json({ error: 'Record not found' });
    }
    await query('DELETE FROM timeline_records WHERE id = ?', [recordId]);
    res.json({ message: 'Record deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
