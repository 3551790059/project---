const express = require('express');
const router = express.Router();
const { query } = require('../config/database');

router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const [rows] = await query('SELECT * FROM members WHERE user_id = ? ORDER BY created_at DESC', [
      userId
    ]);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const [rows] = await query('SELECT * FROM members WHERE id = ? AND user_id = ?', [
      req.params.id,
      userId
    ]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Member not found' });
    }
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, email, phone, department } = req.body;
    const [result] = await query(
      'INSERT INTO members (user_id, name, email, phone, department) VALUES (?, ?, ?, ?, ?) RETURNING id',
      [userId, name, email, phone, department]
    );
    res.status(201).json({ id: result[0].id, name, email, phone, department });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, email, phone, department } = req.body;
    const [result, affectedRows] = await query(
      'UPDATE members SET name = ?, email = ?, phone = ?, department = ? WHERE id = ? AND user_id = ?',
      [name, email, phone, department, req.params.id, userId]
    );
    if (affectedRows === 0) {
      return res.status(404).json({ error: 'Member not found' });
    }
    res.json({ message: 'Member updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const [result, affectedRows] = await query('DELETE FROM members WHERE id = ? AND user_id = ?', [
      req.params.id,
      userId
    ]);
    if (affectedRows === 0) {
      return res.status(404).json({ error: 'Member not found' });
    }
    res.json({ message: 'Member deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:id/projects', async (req, res) => {
  try {
    const userId = req.user.id;
    const [rows] = await query(
      `SELECT p.* FROM projects p 
       INNER JOIN project_members pm ON p.id = pm.project_id 
       INNER JOIN members m ON pm.member_id = m.id
       WHERE m.id = ? AND m.user_id = ?
       AND (
         p.user_id = ? OR EXISTS (
           SELECT 1 FROM project_users pu WHERE pu.project_id = p.id AND pu.user_id = ?
         )
       )`,
      [req.params.id, userId, userId, userId]
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
