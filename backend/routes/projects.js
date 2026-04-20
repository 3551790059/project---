const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const {
  canAccessProject,
  ownsProject,
  getProjectOwnerId
} = require('../helpers/access');

const LIST_WHERE = `(
  p.user_id = ? OR EXISTS (
    SELECT 1 FROM project_users pu WHERE pu.project_id = p.id AND pu.user_id = ?
  )
)`;

router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const [rows] = await query(
      `SELECT p.* FROM projects p WHERE ${LIST_WHERE} ORDER BY p.id ASC`,
      [userId, userId]
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/notifications', async (req, res) => {
  try {
    const userId = req.user.id;
    const [rows] = await query(
      `SELECT
        pu.id,
        pu.project_id,
        pu.created_at,
        p.name AS project_name,
        u.username AS owner_username
      FROM project_users pu
      INNER JOIN projects p ON p.id = pu.project_id
      INNER JOIN users u ON u.id = p.user_id
      WHERE pu.user_id = ?
      ORDER BY pu.created_at DESC
      LIMIT 50`,
      [userId]
    );
    const notifications = rows.map((row) => ({
      id: Number(row.id),
      type: 'project_collaborator_added',
      project_id: Number(row.project_id),
      project_name: row.project_name,
      owner_username: row.owner_username,
      created_at: row.created_at,
      message: `${row.owner_username}将你添加为「${row.project_name}」项目协作者`
    }));
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

function jsonSafeUserRow(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    username: row.username,
    role: row.role,
    created_at: row.created_at
  };
}

router.get('/:id/collaborators', async (req, res) => {
  try {
    const userId = req.user.id;
    const projectId = req.params.id;
    if (!(await canAccessProject(projectId, userId))) {
      return res.status(404).json({ error: 'Project not found' });
    }
    const [ownerRows] = await query(
      `SELECT u.id, u.username, 'owner' as role, p.created_at
       FROM projects p JOIN users u ON p.user_id = u.id
       WHERE p.id = ?`,
      [projectId]
    );
    const [collabRows] = await query(
      `SELECT u.id, u.username, pu.role, pu.created_at
       FROM project_users pu
       JOIN users u ON pu.user_id = u.id
       WHERE pu.project_id = ?
       ORDER BY pu.created_at ASC`,
      [projectId]
    );
    res.json({
      owner: jsonSafeUserRow(ownerRows[0]) || null,
      collaborators: collabRows.map((r) => jsonSafeUserRow(r))
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/:id/collaborators', async (req, res) => {
  try {
    const userId = req.user.id;
    const projectId = req.params.id;
    if (!(await ownsProject(projectId, userId))) {
      return res.status(403).json({ error: '仅项目负责人可添加协作者' });
    }
    const { username } = req.body;
    if (!username || typeof username !== 'string' || !username.trim()) {
      return res.status(400).json({ error: '请填写对方用户名' });
    }
    const name = username.trim();
    const [users] = await query('SELECT id, username FROM users WHERE username = ?', [name]);
    if (users.length === 0) {
      return res.status(404).json({ error: '用户不存在' });
    }
    const target = users[0];
    const [projectRow] = await query('SELECT user_id FROM projects WHERE id = ?', [projectId]);
    if (Number(target.id) === Number(projectRow[0].user_id)) {
      return res.status(400).json({ error: '无需将负责人加为协作者' });
    }
    if (Number(target.id) === Number(userId)) {
      return res.status(400).json({ error: '不能添加自己' });
    }
    try {
      await query('INSERT INTO project_users (project_id, user_id, role) VALUES (?, ?, ?)', [
        projectId,
        target.id,
        'member'
      ]);
    } catch (e) {
      if (e.code === '23505') { // PostgreSQL unique violation
        return res.status(409).json({ error: '该用户已是协作者' });
      }
      throw e;
    }
    res.status(201).json({ message: '已添加协作者', user_id: target.id, username: target.username });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:id/collaborators/:collabUserId', async (req, res) => {
  try {
    const userId = req.user.id;
    const projectId = req.params.id;
    const collabUserId = req.params.collabUserId;
    if (!(await ownsProject(projectId, userId))) {
      return res.status(403).json({ error: '仅项目负责人可移除协作者' });
    }
    const [projectRow] = await query('SELECT user_id FROM projects WHERE id = ?', [projectId]);
    if (!projectRow.length) {
      return res.status(404).json({ error: 'Project not found' });
    }
    if (Number(collabUserId) === Number(projectRow[0].user_id)) {
      return res.status(400).json({ error: '不能移除项目负责人' });
    }
    const [result, affectedRows] = await query(
      'DELETE FROM project_users WHERE project_id = ? AND user_id = ?',
      [projectId, collabUserId]
    );
    if (affectedRows === 0) {
      return res.status(404).json({ error: '未找到该协作者' });
    }
    res.json({ message: '已移除协作者' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const projectId = req.params.id;
    const [rows] = await query(`SELECT p.* FROM projects p WHERE p.id = ? AND ${LIST_WHERE}`, [
      projectId,
      userId,
      userId
    ]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }
    const proj = rows[0];
    const [ownerU] = await query('SELECT username FROM users WHERE id = ?', [proj.user_id]);
    proj.owner_username = ownerU[0]?.username || null;
    proj.is_owner = Number(proj.user_id) === Number(userId);
    if (!proj.is_owner) {
      const [cr] = await query(
        'SELECT 1 FROM project_users WHERE project_id = ? AND user_id = ? LIMIT 1',
        [projectId, userId]
      );
      proj.is_collaborator = cr.length > 0;
    } else {
      proj.is_collaborator = false;
    }
    res.json(proj);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, description } = req.body;
    const [result] = await query(
      'INSERT INTO projects (user_id, name, description) VALUES (?, ?, ?) RETURNING id',
      [userId, name, description]
    );
    res.status(201).json({ id: result[0].id, name, description, status: '项目确定' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const projectId = req.params.id;
    if (!(await canAccessProject(projectId, userId))) {
      return res.status(404).json({ error: 'Project not found' });
    }
    const { name, description, status } = req.body;
    const [result, affectedRows] = await query('UPDATE projects SET name = ?, description = ?, status = ? WHERE id = ?', [
      name,
      description,
      status,
      projectId
    ]);
    if (affectedRows === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }
    res.json({ message: 'Project updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const projectId = req.params.id;
    if (!(await ownsProject(projectId, userId))) {
      return res.status(403).json({ error: '仅项目负责人可删除项目' });
    }
    const [result, affectedRows] = await query('DELETE FROM projects WHERE id = ? AND user_id = ?', [projectId, userId]);
    if (affectedRows === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }
    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:id/members', async (req, res) => {
  try {
    const userId = req.user.id;
    const projectId = req.params.id;
    if (!(await canAccessProject(projectId, userId))) {
      return res.status(404).json({ error: 'Project not found' });
    }
    const [rows] = await query(
      `SELECT m.* FROM members m 
       INNER JOIN project_members pm ON m.id = pm.member_id 
       WHERE pm.project_id = ?
       ORDER BY m.id ASC`,
      [projectId]
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/:id/members', async (req, res) => {
  try {
    const userId = req.user.id;
    const projectId = req.params.id;
    if (!(await canAccessProject(projectId, userId))) {
      return res.status(404).json({ error: 'Project not found' });
    }
    const ownerId = await getProjectOwnerId(projectId);
    const { member_id } = req.body;
    const memberId = Number(member_id);
    if (!Number.isInteger(memberId) || memberId <= 0) {
      return res.status(400).json({ success: false, error: '无效的成员' });
    }

    const [allowedRows] = await query(
      `SELECT 1
       FROM members m
       WHERE m.id = ?
         AND (
           m.user_id = ?
           OR m.user_id = ?
           OR EXISTS (
             SELECT 1
             FROM project_users pu
             WHERE pu.project_id = ?
               AND pu.user_id = m.user_id
           )
         )
       LIMIT 1`,
      [memberId, userId, ownerId, projectId]
    );
    if (!allowedRows.length) {
      return res.status(400).json({ success: false, error: '无效的成员（须为项目协作范围内成员）' });
    }

    const [existing] = await query(
      'SELECT * FROM project_members WHERE project_id = ? AND member_id = ?',
      [projectId, memberId]
    );

    if (existing.length > 0) {
      return res.status(200).json({ success: true, message: '成员已存在于该项目中' });
    }

    await query('INSERT INTO project_members (project_id, member_id) VALUES (?, ?)', [
      projectId,
      memberId
    ]);
    res.status(200).json({ success: true, message: '成员添加成功' });
  } catch (error) {
    res.status(500).json({ success: false, error: '添加成员失败' });
  }
});

router.delete('/:id/members/:memberId', async (req, res) => {
  try {
    const userId = req.user.id;
    const projectId = req.params.id;
    if (!(await canAccessProject(projectId, userId))) {
      return res.status(404).json({ error: 'Project not found' });
    }
    await query('DELETE FROM project_members WHERE project_id = ? AND member_id = ?', [
      projectId,
      req.params.memberId
    ]);
    res.json({ message: 'Member removed from project' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
