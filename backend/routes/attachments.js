const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const multer = require('multer');
const { timelineRecordAccessible, issueOwned, attachmentAccessible } = require('../helpers/access');

const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    file.originalname = Buffer.from(file.originalname, 'latin1').toString('utf8');
    cb(null, true);
  }
});

router.get('/record/:recordId/:recordType', async (req, res) => {
  try {
    const userId = req.user.id;
    const { recordId, recordType } = req.params;
    const rid = parseInt(recordId, 10);
    if (recordType === 'timeline') {
      if (!(await timelineRecordAccessible(rid, userId))) {
        return res.status(404).json({ error: 'Not found' });
      }
    } else if (recordType === 'issue') {
      if (!(await issueOwned(rid, userId))) {
        return res.status(404).json({ error: 'Not found' });
      }
    } else {
      return res.status(400).json({ error: 'Invalid record type' });
    }

    const [rows] = await query(
      'SELECT id, record_id, record_type, file_name, file_type, created_at FROM attachments WHERE record_id = ? AND record_type = ? ORDER BY created_at DESC',
      [recordId, recordType]
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    if (!(await attachmentAccessible(req.params.id, userId))) {
      return res.status(404).json({ error: 'Attachment not found' });
    }
    const [rows] = await query('SELECT * FROM attachments WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Attachment not found' });
    }
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', upload.single('file'), async (req, res) => {
  try {
    const userId = req.user.id;
    const { record_id, record_type } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const rid = parseInt(record_id, 10);
    if (record_type === 'timeline') {
      if (!(await timelineRecordAccessible(rid, userId))) {
        return res.status(400).json({ error: '无效的记录' });
      }
    } else if (record_type === 'issue') {
      if (!(await issueOwned(rid, userId))) {
        return res.status(400).json({ error: '无效的记录' });
      }
    } else {
      return res.status(400).json({ error: 'Invalid record type' });
    }

    const fileName = file.originalname;

    const base64Data = file.buffer.toString('base64');
    const fileData = `data:${file.mimetype};base64,${base64Data}`;

    const [result] = await query(
      'INSERT INTO attachments (record_id, record_type, file_name, file_type, file_data) VALUES (?, ?, ?, ?, ?) RETURNING id',
      [record_id, record_type, fileName, file.mimetype, fileData]
    );

    res.status(201).json({
      id: result[0].id,
      record_id,
      record_type,
      file_name: fileName,
      file_type: file.mimetype
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    if (!(await attachmentAccessible(req.params.id, userId))) {
      return res.status(404).json({ error: 'Attachment not found' });
    }
    await query('DELETE FROM attachments WHERE id = ?', [req.params.id]);
    res.json({ message: 'Attachment deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
