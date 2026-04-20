const express = require('express');
const router = express.Router();
const { query, getConnection } = require('../config/database');
const { projectOwned, projectPlanOwned } = require('../helpers/access');

router.get('/project/:projectId', async (req, res) => {
  try {
    const userId = req.user.id;
    if (!(await projectOwned(req.params.projectId, userId))) {
      return res.status(404).json({ error: 'Project not found' });
    }
    const { projectId } = req.params;
    const [rows] = await query('SELECT * FROM project_plan WHERE project_id = ? ORDER BY order_index', [projectId]);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: '获取项目计划失败' });
  }
});

router.post('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      project_id,
      phase,
      task_name,
      task_content,
      estimated_hours,
      start_date,
      planned_end_date,
      responsible_person,
      completion_status,
      milestone,
      remarks,
      order_index
    } = req.body;
    if (!(await projectOwned(project_id, userId))) {
      return res.status(400).json({ error: '无效的项目' });
    }
    const [result] = await query(
      'INSERT INTO project_plan (project_id, phase, task_name, task_content, estimated_hours, start_date, planned_end_date, responsible_person, completion_status, milestone, remarks, order_index) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id',
      [
        project_id,
        phase,
        task_name,
        task_content,
        estimated_hours,
        start_date,
        planned_end_date,
        responsible_person,
        completion_status || '未开始',
        milestone || '否',
        remarks,
        order_index || 0
      ]
    );
    res.json({ id: result[0].id, ...req.body });
  } catch (error) {
    res.status(500).json({ error: '创建项目计划失败' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    if (!(await projectPlanOwned(id, userId))) {
      return res.status(404).json({ error: 'Not found' });
    }
    const {
      phase,
      task_name,
      task_content,
      estimated_hours,
      start_date,
      planned_end_date,
      responsible_person,
      completion_status,
      milestone,
      remarks,
      order_index
    } = req.body;
    await query(
      'UPDATE project_plan SET phase = ?, task_name = ?, task_content = ?, estimated_hours = ?, start_date = ?, planned_end_date = ?, responsible_person = ?, completion_status = ?, milestone = ?, remarks = ?, order_index = ? WHERE id = ?',
      [
        phase,
        task_name,
        task_content,
        estimated_hours,
        start_date,
        planned_end_date,
        responsible_person,
        completion_status,
        milestone,
        remarks,
        order_index || 0,
        id
      ]
    );
    res.json({ id, ...req.body });
  } catch (error) {
    res.status(500).json({ error: '更新项目计划失败' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    if (!(await projectPlanOwned(id, userId))) {
      return res.status(404).json({ error: 'Not found' });
    }
    await query('DELETE FROM project_plan WHERE id = ?', [id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: '删除项目计划失败' });
  }
});

router.post('/batch', async (req, res) => {
  const connection = await getConnection();
  try {
    const userId = req.user.id;
    const { project_id, plans } = req.body;
    if (!Array.isArray(plans)) {
      return res.status(400).json({ error: '计划数据必须是数组' });
    }
    if (!(await projectOwned(project_id, userId))) {
      return res.status(400).json({ error: '无效的项目' });
    }

    await connection.beginTransaction();

    try {
      await connection.query('DELETE FROM project_plan WHERE project_id = ?', [project_id]);

      for (const plan of plans) {
        await connection.query(
          'INSERT INTO project_plan (project_id, phase, task_name, task_content, estimated_hours, start_date, planned_end_date, responsible_person, completion_status, milestone, remarks, order_index) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [
            project_id,
            plan.phase,
            plan.task_name,
            plan.task_content,
            plan.estimated_hours,
            plan.start_date,
            plan.planned_end_date,
            plan.responsible_person,
            plan.completion_status || '未开始',
            plan.milestone || '否',
            plan.remarks,
            plan.order_index || 0
          ]
        );
      }

      await connection.commit();
      res.json({ success: true, count: plans.length });
    } catch (error) {
      await connection.rollback();
      throw error;
    }
  } catch (error) {
    res.status(500).json({ error: '批量更新项目计划失败' });
  } finally {
    connection.release();
  }
});

module.exports = router;
