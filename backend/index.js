const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

const projectsRouter = require('./routes/projects');
const membersRouter = require('./routes/members');
const projectDataRouter = require('./routes/projectData');
const projectFilesRouter = require('./routes/projectFiles');
const projectPlanRouter = require('./routes/projectPlan');
const statsRouter = require('./routes/stats');
const projectActivitiesRouter = require('./routes/projectActivities');
const projectIssuesRouter = require('./routes/projectIssues');
const groupsChatRouter = require('./routes/groupsChat');
const timelineRecordsRouter = require('./routes/timelineRecords');
const attachmentsRouter = require('./routes/attachments');
const todosRouter = require('./routes/todos');
const authRouter = require('./routes/auth');
const authMiddleware = authRouter.authMiddleware;

app.use('/api/auth', authRouter);

app.use((req, res, next) => {
  if (!req.path.startsWith('/api')) return next();
  if (req.path.startsWith('/api/auth')) return next();
  return authMiddleware(req, res, next);
});

app.use('/api/projects', projectsRouter);
app.use('/api/members', membersRouter);
app.use('/api/project-data', projectDataRouter);
app.use('/api/project-files', projectFilesRouter);
app.use('/api/project-plan', projectPlanRouter);
app.use('/api/stats', statsRouter);
app.use('/api/project-activities', projectActivitiesRouter);
app.use('/api/project-issues', projectIssuesRouter);
app.use('/api/groups-chat', groupsChatRouter);
app.use('/api/timeline-records', timelineRecordsRouter);
app.use('/api/attachments', attachmentsRouter);
app.use('/api/todos', todosRouter);

// 静态文件路径
const frontendDistPath = path.resolve(__dirname, '..', 'frontend', 'dist');
console.log('静态文件路径:', frontendDistPath);
app.use(express.static(frontendDistPath));

app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) {
    res.json({ message: 'API endpoint not found' });
  } else {
    try {
      const indexPath = path.join(frontendDistPath, 'index.html');
      console.log('尝试加载:', indexPath);
      res.sendFile(indexPath);
    } catch (error) {
      console.error('加载 index.html 失败:', error);
      res.status(500).json({ error: '服务器内部错误' });
    }
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
