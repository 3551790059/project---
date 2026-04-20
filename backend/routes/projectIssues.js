const express = require('express');
const router = express.Router();
const { query, getConnection } = require('../config/database');
const { projectOwned, issueOwned } = require('../helpers/access');

router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 15;
    const offset = (page - 1) * pageSize;
    const priority = req.query.priority;
    const project_id = req.query.project_id;
    const is_resolved = req.query.is_resolved;
    const search = req.query.search;

    let whereClause = ` AND (p.user_id = ? OR EXISTS (
      SELECT 1 FROM project_users pu WHERE pu.project_id = p.id AND pu.user_id = ?
    ))`;
    const params = [userId, userId];

    if (priority) {
      whereClause += ' AND pi.priority = ?';
      params.push(priority);
    }

    if (project_id) {
      whereClause += ' AND pi.project_id = ?';
      params.push(project_id);
    }

    if (is_resolved !== undefined && is_resolved !== null && is_resolved !== '') {
      whereClause += ' AND pi.is_resolved = ?';
      params.push(is_resolved === 'true' || is_resolved === true);
    }

    if (search) {
      whereClause += ' AND (pi.description LIKE ? OR pi.proposer LIKE ? OR pi.solution LIKE ? OR pi.verifier LIKE ? OR p.name LIKE ?)';
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam, searchParam, searchParam, searchParam);
    }

    const [rows] = await query(
      `SELECT pi.*, p.name as project_name 
       FROM project_issues pi
       INNER JOIN projects p ON pi.project_id = p.id
       WHERE 1=1${whereClause}
       ORDER BY pi.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );

    for (const issue of rows) {
      const [attachments] = await query(
        'SELECT id, record_id, record_type, file_name, file_type, created_at FROM attachments WHERE record_id = ? AND record_type = ? ORDER BY created_at DESC',
        [issue.id, 'issue']
      );
      issue.attachments = attachments;
    }

    const [countResult] = await query(
      `SELECT COUNT(*) as total 
       FROM project_issues pi
       INNER JOIN projects p ON pi.project_id = p.id
       WHERE 1=1${whereClause}`,
      params
    );

    const total = countResult[0].total;

    res.json({
      data: rows,
      total,
      page,
      pageSize
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/project/:projectId', async (req, res) => {
  try {
    const userId = req.user.id;
    if (!(await projectOwned(req.params.projectId, userId))) {
      return res.status(404).json({ error: 'Project not found' });
    }
    const [rows] = await query(
      `SELECT pi.*, p.name as project_name 
       FROM project_issues pi
       INNER JOIN projects p ON pi.project_id = p.id
       WHERE pi.project_id = ? AND (p.user_id = ? OR EXISTS (
         SELECT 1 FROM project_users pu WHERE pu.project_id = p.id AND pu.user_id = ?
       ))
       ORDER BY pi.created_at DESC`,
      [req.params.projectId, userId, userId]
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const { project_id, description, proposer, propose_date, priority, is_development_process, is_resolved, solution, verifier } = req.body;
    if (!(await projectOwned(project_id, userId))) {
      return res.status(400).json({ error: '无效的项目' });
    }
    const normalizedProposeDate = propose_date ? propose_date : null;
    const normalizedIsDevProcess = is_development_process !== undefined ? is_development_process : false;
    const normalizedIsResolved = is_resolved !== undefined ? is_resolved : false;

    const [result] = await query(
      'INSERT INTO project_issues (project_id, description, proposer, propose_date, priority, is_development_process, is_resolved, solution, verifier) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id',
      [
        project_id,
        description || null,
        proposer || null,
        normalizedProposeDate,
        priority || 'medium',
        normalizedIsDevProcess,
        normalizedIsResolved,
        solution || null,
        verifier || null
      ]
    );
    res.status(201).json({
      id: result[0].id,
      project_id,
      description,
      proposer,
      propose_date: normalizedProposeDate,
      priority: priority || 'medium',
      is_development_process: normalizedIsDevProcess,
      is_resolved: normalizedIsResolved,
      solution,
      verifier
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    if (!(await issueOwned(req.params.id, userId))) {
      return res.status(404).json({ error: 'Issue not found' });
    }
    const { project_id, description, proposer, propose_date, priority, is_development_process, is_resolved, solution, verifier, retained_attachment_ids } = req.body;
    if (project_id != null && !(await projectOwned(project_id, userId))) {
      return res.status(400).json({ error: '无效的项目' });
    }

    const normalizedProposeDate = propose_date ? propose_date : null;
    const normalizedIsDevProcess = is_development_process !== undefined ? is_development_process : false;
    const normalizedIsResolved = is_resolved !== undefined ? is_resolved : false;

    await query(
      `UPDATE project_issues SET project_id = ?, description = ?, proposer = ?, propose_date = ?, priority = ?, is_development_process = ?, is_resolved = ?, solution = ?, verifier = ? WHERE id = ?`,
      [
        project_id,
        description || null,
        proposer || null,
        normalizedProposeDate,
        priority,
        normalizedIsDevProcess,
        normalizedIsResolved,
        solution || null,
        verifier || null,
        req.params.id
      ]
    );

    if (retained_attachment_ids && Array.isArray(retained_attachment_ids) && retained_attachment_ids.length > 0) {
      const placeholders = retained_attachment_ids.map(() => '?').join(',');
      await query(
        `DELETE FROM attachments WHERE record_id = ? AND record_type = 'issue' AND id NOT IN (${placeholders})`,
        [req.params.id, ...retained_attachment_ids]
      );
    } else {
      await query("DELETE FROM attachments WHERE record_id = ? AND record_type = 'issue'", [req.params.id]);
    }

    res.json({ message: 'Issue updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    if (!(await issueOwned(req.params.id, userId))) {
      return res.status(404).json({ error: 'Issue not found' });
    }
    const [result, affectedRows] = await query('DELETE FROM project_issues WHERE id = ?', [req.params.id]);
    if (affectedRows === 0) {
      return res.status(404).json({ error: 'Issue not found' });
    }
    res.json({ message: 'Issue deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 批量导入问题
router.post('/batch', async (req, res) => {
  const connection = await getConnection();
  try {
    await connection.beginTransaction();

    const userId = req.user.id;
    const { project_id, issues } = req.body;

    if (!(await projectOwned(project_id, userId))) {
      await connection.rollback();
      return res.status(400).json({ error: '无效的项目' });
    }

    if (!Array.isArray(issues) || issues.length === 0) {
      await connection.rollback();
      return res.status(400).json({ error: '请提供要导入的问题数据' });
    }

    const results = [];
    let successCount = 0;
    let failCount = 0;

    for (const issue of issues) {
      try {
        const { description, proposer, propose_date, priority, is_development_process, is_resolved, solution, verifier } = issue;
        
        const normalizedProposeDate = propose_date ? propose_date : null;
        const normalizedIsDevProcess = is_development_process !== undefined ? is_development_process : false;
        const normalizedIsResolved = is_resolved !== undefined ? is_resolved : false;

        const [result] = await connection.query(
          'INSERT INTO project_issues (project_id, description, proposer, propose_date, priority, is_development_process, is_resolved, solution, verifier) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id',
          [
            project_id,
            description || null,
            proposer || null,
            normalizedProposeDate,
            priority || 'medium',
            normalizedIsDevProcess,
            normalizedIsResolved,
            solution || null,
            verifier || null
          ]
        );

        results.push({
          success: true,
          id: result[0].id,
          error: null
        });
        successCount++;
      } catch (error) {
        results.push({
          success: false,
          error: error.message
        });
        failCount++;
      }
    }

    await connection.commit();

    res.json({
      success: true,
      successCount,
      failCount,
      results
    });
  } catch (error) {
    await connection.rollback();
    res.status(500).json({ error: error.message });
  } finally {
    connection.release();
  }
});

module.exports = router;
