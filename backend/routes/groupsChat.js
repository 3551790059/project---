const express = require('express');
const router = express.Router();
const { query, getConnection } = require('../config/database');
const { canAccessProject, groupAccessible, canManageGroup, memberOwned } = require('../helpers/access');

router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const [groups] = await query(
      `
      SELECT g.*, p.name as project_name 
      FROM groups_chat g 
      LEFT JOIN projects p ON g.project_id = p.id 
      WHERE g.user_id = ?
      OR (
        g.project_id IS NOT NULL
        AND EXISTS (
          SELECT 1 FROM projects px WHERE px.id = g.project_id
          AND (px.user_id = ? OR EXISTS (
            SELECT 1 FROM project_users pu WHERE pu.project_id = px.id AND pu.user_id = ?
          ))
        )
      )
      ORDER BY g.created_at DESC
    `,
      [userId, userId, userId]
    );

    const groupsWithMembers = await Promise.all(
      groups.map(async (group) => {
        const [members] = await query(
          `
        SELECT m.* 
        FROM members m 
        JOIN group_members gm ON m.id = gm.member_id 
        WHERE gm.group_id = ?
      `,
          [group.id]
        );
        return { ...group, members };
      })
    );

    res.json(groupsWithMembers);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, platform, description, project_id } = req.body;
    if (project_id != null && project_id !== '' && !(await canAccessProject(project_id, userId))) {
      return res.status(400).json({ error: '无效的项目' });
    }
    const [result] = await query(
      'INSERT INTO groups_chat (user_id, name, platform, description, project_id) VALUES (?, ?, ?, ?, ?) RETURNING id',
      [userId, name, platform || 'wechat', description, project_id || null]
    );
    res.status(201).json({
      id: result[0].id,
      name,
      platform: platform || 'wechat',
      description,
      project_id: project_id || null,
      user_id: userId
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const groupId = req.params.id;
    if (!(await canManageGroup(groupId, userId))) {
      return res.status(404).json({ error: 'Group not found' });
    }
    const { name, platform, description, project_id } = req.body;
    if (project_id != null && project_id !== '' && !(await canAccessProject(project_id, userId))) {
      return res.status(400).json({ error: '无效的项目' });
    }
    await query(
      'UPDATE groups_chat SET name = ?, platform = ?, description = ?, project_id = ? WHERE id = ?',
      [name, platform, description, project_id || null, groupId]
    );
    res.json({ message: 'Group updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const groupId = req.params.id;
    if (!(await canManageGroup(groupId, userId))) {
      return res.status(404).json({ error: 'Group not found' });
    }
    await query('DELETE FROM groups_chat WHERE id = ?', [groupId]);
    res.json({ message: 'Group deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/:id/members', async (req, res) => {
  const connection = await getConnection();
  try {
    const userId = req.user.id;
    const groupId = req.params.id;
    if (!(await groupAccessible(groupId, userId))) {
      return res.status(404).json({ error: 'Group not found' });
    }
    const { member_ids } = req.body;
    if (!Array.isArray(member_ids) || member_ids.length === 0) {
      return res.status(400).json({ error: 'member_ids 不能为空' });
    }
    const [grows] = await query('SELECT project_id FROM groups_chat WHERE id = ?', [groupId]);
    const projectId = grows[0]?.project_id ? Number(grows[0].project_id) : null;

    for (const mid of member_ids) {
      const memberId = Number(mid);
      if (!Number.isInteger(memberId) || memberId <= 0) {
        return res.status(400).json({ error: '无效的人员' });
      }
      if (projectId) {
        const [okRows] = await query(
          'SELECT 1 FROM project_members WHERE project_id = ? AND member_id = ? LIMIT 1',
          [projectId, memberId]
        );
        if (!okRows.length) {
          return res.status(400).json({ error: '无效的人员（仅可添加项目成员）' });
        }
      } else if (!(await memberOwned(memberId, userId))) {
        return res.status(400).json({ error: '无效的人员（仅可添加你自己的通讯录人员）' });
      }
    }

    await connection.beginTransaction();
    for (const memberId of member_ids) {
      await connection.query('INSERT INTO group_members (group_id, member_id) VALUES (?, ?)', [groupId, memberId]);
    }
    await connection.commit();

    res.json({ message: 'Members added successfully' });
  } catch (error) {
    await connection.rollback();
    res.status(500).json({ error: error.message });
  } finally {
    connection.release();
  }
});

module.exports = router;
