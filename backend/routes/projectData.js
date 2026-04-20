const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const { projectOwned, projectDataOwned } = require('../helpers/access');

router.get('/project/:projectId', async (req, res) => {
  try {
    const userId = req.user.id;
    if (!(await projectOwned(req.params.projectId, userId))) {
      return res.status(404).json({ error: 'Project not found' });
    }
    const [rows] = await query(
      'SELECT * FROM project_data WHERE project_id = ? ORDER BY created_at DESC',
      [req.params.projectId]
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/project/:projectId/:dataType', async (req, res) => {
  try {
    const userId = req.user.id;
    if (!(await projectOwned(req.params.projectId, userId))) {
      return res.status(404).json({ error: 'Project not found' });
    }
    const [rows] = await query(
      'SELECT * FROM project_data WHERE project_id = ? AND data_type = ? ORDER BY created_at DESC',
      [req.params.projectId, req.params.dataType]
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const { project_id, data_type, content } = req.body;
    if (!(await projectOwned(project_id, userId))) {
      return res.status(400).json({ error: '无效的项目' });
    }
    const [result] = await query(
      'INSERT INTO project_data (project_id, data_type, content) VALUES (?, ?, ?) RETURNING id',
      [project_id, data_type, content]
    );
    res.status(201).json({ id: result[0].id, project_id, data_type, content });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    if (!(await projectDataOwned(req.params.id, userId))) {
      return res.status(404).json({ error: 'Not found' });
    }
    const { content } = req.body;
    await query('UPDATE project_data SET content = ? WHERE id = ?', [content, req.params.id]);
    res.json({ message: 'Project data updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    if (!(await projectDataOwned(req.params.id, userId))) {
      return res.status(404).json({ error: 'Not found' });
    }
    const [result, affectedRows] = await query('DELETE FROM project_data WHERE id = ?', [req.params.id]);
    if (affectedRows === 0) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.json({ message: 'Project data deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
