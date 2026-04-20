const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const { projectOwned, projectActivityOwned } = require('../helpers/access');

router.get('/project/:projectId', async (req, res) => {
  try {
    const userId = req.user.id;
    if (!(await projectOwned(req.params.projectId, userId))) {
      return res.status(404).json({ error: 'Project not found' });
    }
    const [rows] = await query(
      'SELECT * FROM project_activities WHERE project_id = ? ORDER BY created_at DESC',
      [req.params.projectId]
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const { project_id, activity_type, related_id, actor, action, description } = req.body;
    if (!(await projectOwned(project_id, userId))) {
      return res.status(400).json({ error: '无效的项目' });
    }
    const [result] = await query(
      'INSERT INTO project_activities (project_id, activity_type, related_id, actor, action, description) VALUES (?, ?, ?, ?, ?, ?) RETURNING id',
      [project_id, activity_type, related_id, actor, action, description]
    );
    res.status(201).json({
      id: result[0].id,
      project_id,
      activity_type,
      related_id,
      actor,
      action,
      description
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    if (!(await projectActivityOwned(req.params.id, userId))) {
      return res.status(404).json({ error: 'Not found' });
    }
    await query('DELETE FROM project_activities WHERE id = ?', [req.params.id]);
    res.json({ message: 'Activity deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
