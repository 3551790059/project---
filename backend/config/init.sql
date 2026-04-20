CREATE DATABASE IF NOT EXISTS project_manager CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE project_manager;

-- 用户表须先于 projects / members 创建（外键依赖）
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(6) NOT NULL COMMENT '登录名：中文或英文字符，最多6个字符',
  password VARCHAR(10) NOT NULL COMMENT '密码明文存储（应用层校验格式），最多10位',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_users_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS projects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL COMMENT '项目归属用户，数据隔离',
  name VARCHAR(255) NOT NULL,
  description TEXT,
  status VARCHAR(50) DEFAULT '项目确定',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_projects_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS members (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL COMMENT '人员归属用户，数据隔离',
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(20),
  department VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_members_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS project_members (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  member_id INT NOT NULL,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
  UNIQUE KEY unique_project_member (project_id, member_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 项目协作者（负责人不写入此表，负责人为 projects.user_id）
CREATE TABLE IF NOT EXISTS project_users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  user_id INT NOT NULL,
  role VARCHAR(20) DEFAULT 'member' COMMENT 'member：参与协作',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uk_project_users (project_id, user_id),
  INDEX idx_project_users_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS project_data (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  data_type VARCHAR(50) NOT NULL,
  content TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS project_files (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  file_type VARCHAR(100),
  file_data LONGTEXT NOT NULL,
  data_type VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS project_plan (
  id INT AUTO_INCREMENT PRIMARY KEY,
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
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 人物表（复用members表）
-- 不再创建独立的people表，直接使用members表

-- 群聊表
CREATE TABLE IF NOT EXISTS groups_chat (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL COMMENT '群聊归属用户，数据隔离',
  name VARCHAR(255) NOT NULL COMMENT '群聊名称',
  platform VARCHAR(50) DEFAULT 'wechat' COMMENT '平台：wechat, qq, dingtalk, etc.',
  description TEXT COMMENT '备注',
  project_id INT COMMENT '关联项目ID',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL,
  INDEX idx_groups_chat_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 群聊成员关联表
CREATE TABLE IF NOT EXISTS group_members (
  id INT AUTO_INCREMENT PRIMARY KEY,
  group_id INT NOT NULL,
  member_id INT NOT NULL,
  FOREIGN KEY (group_id) REFERENCES groups_chat(id) ON DELETE CASCADE,
  FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
  UNIQUE KEY unique_group_member (group_id, member_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



-- 时间线记录表
CREATE TABLE IF NOT EXISTS timeline_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL COMMENT '标题',
  content TEXT COMMENT '内容',
  event_time DATETIME NOT NULL COMMENT '发生时间',
  project_id INT COMMENT '关联项目ID',
  group_id INT COMMENT '关联群聊ID',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL,
  FOREIGN KEY (group_id) REFERENCES groups_chat(id) ON DELETE SET NULL,
  INDEX idx_event_time (event_time),
  INDEX idx_project_id (project_id),
  INDEX idx_group_id (group_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 记录-人物关联表（使用members表）
CREATE TABLE IF NOT EXISTS record_people (
  id INT AUTO_INCREMENT PRIMARY KEY,
  record_id INT NOT NULL,
  member_id INT NOT NULL,
  FOREIGN KEY (record_id) REFERENCES timeline_records(id) ON DELETE CASCADE,
  FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
  UNIQUE KEY unique_record_person (record_id, member_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



-- 附件表（存储base64数据，与project_files保持一致）
CREATE TABLE IF NOT EXISTS attachments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  record_id INT NOT NULL COMMENT '关联的记录ID',
  record_type VARCHAR(20) NOT NULL COMMENT '记录类型：timeline, issue',
  file_name VARCHAR(255) NOT NULL COMMENT '文件名',
  file_type VARCHAR(100) COMMENT '文件类型',
  file_data LONGTEXT NOT NULL COMMENT '文件base64数据',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_record_id (record_id),
  INDEX idx_record_type (record_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 项目活动时间线表（保留原有）
CREATE TABLE IF NOT EXISTS project_activities (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  activity_type VARCHAR(50) NOT NULL COMMENT '活动类型：task, member, file, data, plan, issue',
  related_id INT COMMENT '关联的ID（任务ID、成员ID、文件ID等）',
  actor VARCHAR(100) NOT NULL COMMENT '操作人',
  action VARCHAR(255) NOT NULL COMMENT '操作内容',
  description TEXT COMMENT '详细描述',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  INDEX idx_project_id (project_id),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 项目遗留问题表（重构）
CREATE TABLE IF NOT EXISTS project_issues (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  description TEXT COMMENT '问题描述',
  proposer VARCHAR(100) COMMENT '提出人',
  propose_date DATE COMMENT '提出日期',
  priority VARCHAR(20) DEFAULT 'medium' COMMENT '优先级：low, medium, high',
  is_development_process BOOLEAN DEFAULT FALSE COMMENT '是否开发处理',
  is_resolved BOOLEAN DEFAULT FALSE COMMENT '是否解决',
  solution TEXT COMMENT '问题解决对策',
  verifier VARCHAR(100) COMMENT '验证人',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  INDEX idx_project_id (project_id),
  INDEX idx_priority (priority),
  INDEX idx_is_resolved (is_resolved)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 待办事项表
CREATE TABLE IF NOT EXISTS todos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL COMMENT '待办事项标题',
  description TEXT COMMENT '待办事项描述',
  project_id INT NOT NULL COMMENT '所属项目ID',
  status VARCHAR(20) DEFAULT 'pending' COMMENT '状态：pending（未完成）, completed（已完成）',
  assignee VARCHAR(100) COMMENT '负责人',
  remark TEXT COMMENT '备注',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  INDEX idx_project_id (project_id),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

