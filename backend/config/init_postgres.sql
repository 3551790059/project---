-- PostgreSQL 版本的数据库初始化脚本

-- 创建数据库（本地开发时使用）
CREATE DATABASE project_manager;

-- 连接到数据库（在 psql 中使用 \c project_manager）
\c project_manager;

-- 创建函数：自动更新 updated_at 时间戳
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 用户表
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(6) NOT NULL,
  password VARCHAR(10) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (username)
);

COMMENT ON COLUMN users.username IS '登录名：中文或英文字符，最多6个字符';
COMMENT ON COLUMN users.password IS '密码明文存储（应用层校验格式），最多10位';

CREATE TABLE IF NOT EXISTS projects (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  status VARCHAR(50) DEFAULT '项目确定',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

COMMENT ON COLUMN projects.user_id IS '项目归属用户，数据隔离';

CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id);

CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON projects
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TABLE IF NOT EXISTS members (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(20),
  department VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

COMMENT ON COLUMN members.user_id IS '人员归属用户，数据隔离';

CREATE INDEX IF NOT EXISTS idx_members_user_id ON members(user_id);

CREATE TABLE IF NOT EXISTS project_members (
  id SERIAL PRIMARY KEY,
  project_id INT NOT NULL,
  member_id INT NOT NULL,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
  UNIQUE (project_id, member_id)
);

CREATE TABLE IF NOT EXISTS project_users (
  id SERIAL PRIMARY KEY,
  project_id INT NOT NULL,
  user_id INT NOT NULL,
  role VARCHAR(20) DEFAULT 'member',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE (project_id, user_id)
);

COMMENT ON COLUMN project_users.role IS 'member：参与协作';

CREATE INDEX IF NOT EXISTS idx_project_users_user ON project_users(user_id);

CREATE TABLE IF NOT EXISTS project_data (
  id SERIAL PRIMARY KEY,
  project_id INT NOT NULL,
  data_type VARCHAR(50) NOT NULL,
  content TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS project_files (
  id SERIAL PRIMARY KEY,
  project_id INT NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  file_type VARCHAR(100),
  file_data TEXT NOT NULL,
  data_type VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS project_plan (
  id SERIAL PRIMARY KEY,
  project_id INT NOT NULL,
  phase VARCHAR(100) NOT NULL,
  task_name VARCHAR(255) NOT NULL,
  task_content TEXT,
  estimated_hours DECIMAL(10,2),
  start_date DATE,
  planned_end_date DATE,
  responsible_person VARCHAR(100),
  completion_status VARCHAR(50) DEFAULT '未开始',
  milestone VARCHAR(10) DEFAULT '否',
  remarks TEXT,
  order_index INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TRIGGER update_project_plan_updated_at BEFORE UPDATE ON project_plan
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TABLE IF NOT EXISTS groups_chat (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  platform VARCHAR(50) DEFAULT 'wechat',
  description TEXT,
  project_id INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL
);

COMMENT ON COLUMN groups_chat.user_id IS '群聊归属用户，数据隔离';
COMMENT ON COLUMN groups_chat.name IS '群聊名称';
COMMENT ON COLUMN groups_chat.platform IS '平台：wechat, qq, dingtalk, etc.';
COMMENT ON COLUMN groups_chat.description IS '备注';
COMMENT ON COLUMN groups_chat.project_id IS '关联项目ID';

CREATE INDEX IF NOT EXISTS idx_groups_chat_user_id ON groups_chat(user_id);

CREATE TRIGGER update_groups_chat_updated_at BEFORE UPDATE ON groups_chat
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TABLE IF NOT EXISTS group_members (
  id SERIAL PRIMARY KEY,
  group_id INT NOT NULL,
  member_id INT NOT NULL,
  FOREIGN KEY (group_id) REFERENCES groups_chat(id) ON DELETE CASCADE,
  FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
  UNIQUE (group_id, member_id)
);

CREATE TABLE IF NOT EXISTS timeline_records (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  content TEXT,
  event_time TIMESTAMP NOT NULL,
  project_id INT,
  group_id INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL,
  FOREIGN KEY (group_id) REFERENCES groups_chat(id) ON DELETE SET NULL
);

COMMENT ON COLUMN timeline_records.title IS '标题';
COMMENT ON COLUMN timeline_records.content IS '内容';
COMMENT ON COLUMN timeline_records.event_time IS '发生时间';
COMMENT ON COLUMN timeline_records.project_id IS '关联项目ID';
COMMENT ON COLUMN timeline_records.group_id IS '关联群聊ID';

CREATE INDEX IF NOT EXISTS idx_event_time ON timeline_records(event_time);
CREATE INDEX IF NOT EXISTS idx_project_id ON timeline_records(project_id);
CREATE INDEX IF NOT EXISTS idx_group_id ON timeline_records(group_id);

CREATE TRIGGER update_timeline_records_updated_at BEFORE UPDATE ON timeline_records
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TABLE IF NOT EXISTS record_people (
  id SERIAL PRIMARY KEY,
  record_id INT NOT NULL,
  member_id INT NOT NULL,
  FOREIGN KEY (record_id) REFERENCES timeline_records(id) ON DELETE CASCADE,
  FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
  UNIQUE (record_id, member_id)
);

CREATE TABLE IF NOT EXISTS attachments (
  id SERIAL PRIMARY KEY,
  record_id INT NOT NULL,
  record_type VARCHAR(20) NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  file_type VARCHAR(100),
  file_data TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON COLUMN attachments.record_id IS '关联的记录ID';
COMMENT ON COLUMN attachments.record_type IS '记录类型：timeline, issue';
COMMENT ON COLUMN attachments.file_name IS '文件名';
COMMENT ON COLUMN attachments.file_type IS '文件类型';
COMMENT ON COLUMN attachments.file_data IS '文件base64数据';

CREATE INDEX IF NOT EXISTS idx_record_id ON attachments(record_id);
CREATE INDEX IF NOT EXISTS idx_record_type ON attachments(record_type);

CREATE TABLE IF NOT EXISTS project_activities (
  id SERIAL PRIMARY KEY,
  project_id INT NOT NULL,
  activity_type VARCHAR(50) NOT NULL,
  related_id INT,
  actor VARCHAR(100) NOT NULL,
  action VARCHAR(255) NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

COMMENT ON COLUMN project_activities.activity_type IS '活动类型：task, member, file, data, plan, issue';
COMMENT ON COLUMN project_activities.related_id IS '关联的ID（任务ID、成员ID、文件ID等）';
COMMENT ON COLUMN project_activities.actor IS '操作人';
COMMENT ON COLUMN project_activities.action IS '操作内容';
COMMENT ON COLUMN project_activities.description IS '详细描述';

CREATE INDEX IF NOT EXISTS idx_project_id ON project_activities(project_id);
CREATE INDEX IF NOT EXISTS idx_created_at ON project_activities(created_at);

CREATE TABLE IF NOT EXISTS project_issues (
  id SERIAL PRIMARY KEY,
  project_id INT NOT NULL,
  description TEXT,
  proposer VARCHAR(100),
  propose_date DATE,
  priority VARCHAR(20) DEFAULT 'medium',
  is_development_process BOOLEAN DEFAULT FALSE,
  is_resolved BOOLEAN DEFAULT FALSE,
  solution TEXT,
  verifier VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

COMMENT ON COLUMN project_issues.description IS '问题描述';
COMMENT ON COLUMN project_issues.proposer IS '提出人';
COMMENT ON COLUMN project_issues.propose_date IS '提出日期';
COMMENT ON COLUMN project_issues.priority IS '优先级：low, medium, high';
COMMENT ON COLUMN project_issues.is_development_process IS '是否开发处理';
COMMENT ON COLUMN project_issues.is_resolved IS '是否解决';
COMMENT ON COLUMN project_issues.solution IS '问题解决对策';
COMMENT ON COLUMN project_issues.verifier IS '验证人';

CREATE INDEX IF NOT EXISTS idx_project_id ON project_issues(project_id);
CREATE INDEX IF NOT EXISTS idx_priority ON project_issues(priority);
CREATE INDEX IF NOT EXISTS idx_is_resolved ON project_issues(is_resolved);

CREATE TRIGGER update_project_issues_updated_at BEFORE UPDATE ON project_issues
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TABLE IF NOT EXISTS todos (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  project_id INT NOT NULL,
  status VARCHAR(20) DEFAULT 'pending',
  assignee VARCHAR(100),
  remark TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

COMMENT ON COLUMN todos.title IS '待办事项标题';
COMMENT ON COLUMN todos.description IS '待办事项描述';
COMMENT ON COLUMN todos.project_id IS '所属项目ID';
COMMENT ON COLUMN todos.status IS '状态：pending（未完成）, completed（已完成）';
COMMENT ON COLUMN todos.assignee IS '负责人';
COMMENT ON COLUMN todos.remark IS '备注';

CREATE INDEX IF NOT EXISTS idx_project_id ON todos(project_id);
CREATE INDEX IF NOT EXISTS idx_status ON todos(status);

CREATE TRIGGER update_todos_updated_at BEFORE UPDATE ON todos
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
