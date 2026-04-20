const express = require('express');
const router = express.Router();
const { query, execute } = require('../config/database');
const { projectOwned, todoOwned } = require('../helpers/access');

const PROJECT_ACCESS = `(p.user_id = ? OR EXISTS (
  SELECT 1 FROM project_users pu WHERE pu.project_id = p.id AND pu.user_id = ?
))`;

router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const [todos] = await query(
      `
      SELECT t.*, p.name as project_name
      FROM todos t
      INNER JOIN projects p ON t.project_id = p.id
      WHERE ${PROJECT_ACCESS}
      ORDER BY t.created_at DESC
      `,
      [userId, userId]
    );
    res.json(todos);
  } catch (error) {
    console.error('获取待办事项失败:', error);
    res.status(500).json({ error: '获取待办事项失败' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const [todos] = await query(
      `
      SELECT t.*, p.name as project_name
      FROM todos t
      INNER JOIN projects p ON t.project_id = p.id
      WHERE t.id = ? AND ${PROJECT_ACCESS}
      `,
      [req.params.id, userId, userId]
    );

    if (todos.length === 0) {
      return res.status(404).json({ error: '待办事项不存在' });
    }

    res.json(todos[0]);
  } catch (error) {
    console.error('获取待办事项失败:', error);
    res.status(500).json({ error: '获取待办事项失败' });
  }
});

router.post('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const { title, description, project_id, status, assignee, remark } = req.body;

    if (!title || !project_id) {
      return res.status(400).json({ error: '标题和项目不能为空' });
    }

    if (!(await projectOwned(project_id, userId))) {
      return res.status(400).json({ error: '无效的项目' });
    }

    const [result] = await query(
      `
      INSERT INTO todos (title, description, project_id, status, assignee, remark)
      VALUES (?, ?, ?, ?, ?, ?) RETURNING id
      `,
      [title, description, project_id, status || 'pending', assignee, remark]
    );

    const [newTodo] = await query(
      `
      SELECT t.*, p.name as project_name
      FROM todos t
      INNER JOIN projects p ON t.project_id = p.id
      WHERE t.id = ? AND ${PROJECT_ACCESS}
      `,
      [result[0].id, userId, userId]
    );

    res.status(201).json(newTodo[0]);
  } catch (error) {
    console.error('创建待办事项失败:', error);
    res.status(500).json({ error: '创建待办事项失败' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const { title, description, project_id, status, assignee, remark } = req.body;

    const [check] = await query(
      `
      SELECT t.id FROM todos t
      INNER JOIN projects p ON t.project_id = p.id
      WHERE t.id = ? AND ${PROJECT_ACCESS}
      `,
      [req.params.id, userId, userId]
    );
    if (check.length === 0) {
      return res.status(404).json({ error: '待办事项不存在' });
    }

    if (project_id != null && !(await projectOwned(project_id, userId))) {
      return res.status(400).json({ error: '无效的项目' });
    }

    await query(
      `UPDATE todos SET title = ?, description = ?, project_id = ?, status = ?, assignee = ?, remark = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [title, description, project_id, status, assignee, remark, req.params.id]
    );

    const [updatedTodo] = await query(
      `
      SELECT t.*, p.name as project_name
      FROM todos t
      INNER JOIN projects p ON t.project_id = p.id
      WHERE t.id = ? AND ${PROJECT_ACCESS}
      `,
      [req.params.id, userId, userId]
    );

    res.json(updatedTodo[0]);
  } catch (error) {
    console.error('更新待办事项失败:', error);
    res.status(500).json({ error: '更新待办事项失败' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    if (!(await todoOwned(req.params.id, userId))) {
      return res.status(404).json({ error: '待办事项不存在' });
    }
    const [result, affectedRows] = await query('DELETE FROM todos WHERE id = ?', [req.params.id]);

    if (affectedRows === 0) {
      return res.status(404).json({ error: '待办事项不存在' });
    }

    res.json({ message: '待办事项删除成功' });
  } catch (error) {
    console.error('删除待办事项失败:', error);
    res.status(500).json({ error: '删除待办事项失败' });
  }
});

module.exports = router;
