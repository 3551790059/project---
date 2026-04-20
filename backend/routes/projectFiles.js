const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const multer = require('multer');
const { projectOwned, projectFileOwned } = require('../helpers/access');

const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    file.originalname = Buffer.from(file.originalname, 'latin1').toString('utf8');
    cb(null, true);
  }
});

router.get('/project/:projectId', async (req, res) => {
  try {
    const userId = req.user.id;
    if (!(await projectOwned(req.params.projectId, userId))) {
      return res.status(404).json({ error: 'Project not found' });
    }
    const [rows] = await query(
      'SELECT id, project_id, file_name, file_type, created_at, data_type FROM project_files WHERE project_id = ? ORDER BY created_at DESC',
      [req.params.projectId]
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    if (!(await projectFileOwned(req.params.id, userId))) {
      return res.status(404).json({ error: 'File not found' });
    }
    const [rows] = await query('SELECT * FROM project_files WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'File not found' });
    }
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', upload.single('file'), async (req, res) => {
  try {
    const userId = req.user.id;
    const { project_id, data_type } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    if (!(await projectOwned(project_id, userId))) {
      return res.status(400).json({ error: '无效的项目' });
    }

    const fileName = file.originalname;

    const base64Data = file.buffer.toString('base64');
    const fileData = `data:${file.mimetype};base64,${base64Data}`;

    const [result] = await query(
      'INSERT INTO project_files (project_id, file_name, file_type, file_data, data_type) VALUES (?, ?, ?, ?, ?) RETURNING id',
      [project_id, fileName, file.mimetype, fileData, data_type]
    );

    res.status(201).json({
      id: result[0].id,
      project_id,
      file_name: fileName,
      file_type: file.mimetype,
      data_type
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    if (!(await projectFileOwned(req.params.id, userId))) {
      return res.status(404).json({ error: 'File not found' });
    }
    await query('DELETE FROM project_files WHERE id = ?', [req.params.id]);
    res.json({ message: 'File deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
