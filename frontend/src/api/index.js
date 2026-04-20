import request from '@/utils/request'

export const authApi = {
  login: (data) => request.post('/auth/login', data),
  register: (data) => request.post('/auth/register', data),
  me: () => request.get('/auth/me'),
  getUsers: () => request.get('/auth/users')
}

export const statsApi = {
  getStats: () => request.get('/stats')
}

export const projectsApi = {
  getProjects: () => request.get('/projects'),
  getProject: (id) => request.get(`/projects/${id}`),
  createProject: (data) => request.post('/projects', data),
  updateProject: (id, data) => request.put(`/projects/${id}`, data),
  deleteProject: (id) => request.delete(`/projects/${id}`),
  getProjectMembers: (id) => request.get(`/projects/${id}/members`),
  addProjectMember: (id, data) => request.post(`/projects/${id}/members`, data),
  removeProjectMember: (id, memberId) => request.delete(`/projects/${id}/members/${memberId}`),
  getNotifications: () => request.get('/projects/notifications'),
  getCollaborators: (id) => request.get(`/projects/${id}/collaborators`),
  addCollaborator: (id, data) => request.post(`/projects/${id}/collaborators`, data),
  removeCollaborator: (id, userId) => request.delete(`/projects/${id}/collaborators/${userId}`)
}

export const membersApi = {
  getMembers: () => request.get('/members'),
  getMember: (id) => request.get(`/members/${id}`),
  createMember: (data) => request.post('/members', data),
  updateMember: (id, data) => request.put(`/members/${id}`, data),
  deleteMember: (id) => request.delete(`/members/${id}`),
  getMemberProjects: (id) => request.get(`/members/${id}/projects`)
}

export const projectDataApi = {
  getProjectData: (projectId) => request.get(`/project-data/project/${projectId}`),
  getProjectDataByType: (projectId, dataType) => request.get(`/project-data/project/${projectId}/${dataType}`),
  createProjectData: (data) => request.post('/project-data', data),
  updateProjectData: (id, data) => request.put(`/project-data/${id}`, data),
  deleteProjectData: (id) => request.delete(`/project-data/${id}`)
}

export const projectFilesApi = {
  getProjectFiles: (projectId) => request.get(`/project-files/project/${projectId}`),
  getProjectFile: (id) => request.get(`/project-files/${id}`),
  uploadProjectFile: (formData) => {
    return request.post('/project-files', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },
  deleteProjectFile: (id) => request.delete(`/project-files/${id}`)
}

export const projectPlanApi = {
  getProjectPlan: (projectId) => request.get(`/project-plan/project/${projectId}`),
  createProjectPlan: (data) => request.post('/project-plan', data),
  updateProjectPlan: (id, data) => request.put(`/project-plan/${id}`, data),
  deleteProjectPlan: (id) => request.delete(`/project-plan/${id}`),
  batchUpdateProjectPlan: (data) => request.post('/project-plan/batch', data)
}

export const projectActivitiesApi = {
  getProjectActivities: (projectId) => request.get(`/project-activities/project/${projectId}`),
  createProjectActivity: (data) => request.post('/project-activities', data),
  deleteProjectActivity: (id) => request.delete(`/project-activities/${id}`)
}

export const projectIssuesApi = {
  getProjectIssues: (params) => request.get('/project-issues', { params }),
  getProjectIssuesByProject: (projectId) => request.get(`/project-issues/project/${projectId}`),
  createProjectIssue: (data) => request.post('/project-issues', data),
  updateProjectIssue: (id, data) => request.put(`/project-issues/${id}`, data),
  deleteProjectIssue: (id) => request.delete(`/project-issues/${id}`),
  batchImportProjectIssues: (data) => request.post('/project-issues/batch', data)
}

export const groupsChatApi = {
  getGroupsChat: () => request.get('/groups-chat'),
  getGroupChat: (id) => request.get(`/groups-chat/${id}`),
  createGroupChat: (data) => request.post('/groups-chat', data),
  updateGroupChat: (id, data) => request.put(`/groups-chat/${id}`, data),
  deleteGroupChat: (id) => request.delete(`/groups-chat/${id}`),
  addGroupMembers: (id, data) => request.post(`/groups-chat/${id}/members`, data)
}



export const timelineRecordsApi = {
  getTimelineRecords: () => request.get('/timeline-records'),
  getTimelineRecordsByProject: (projectId) => request.get(`/timeline-records/project/${projectId}`),
  getTimelineRecord: (id) => request.get(`/timeline-records/${id}`),
  createTimelineRecord: (data) => request.post('/timeline-records', data),
  updateTimelineRecord: (id, data) => request.put(`/timeline-records/${id}`, data),
  deleteTimelineRecord: (id) => request.delete(`/timeline-records/${id}`)
}

export const attachmentsApi = {
  getAttachmentsByRecord: (recordId, recordType) => request.get(`/attachments/record/${recordId}/${recordType}`),
  getAttachment: (id) => request.get(`/attachments/${id}`),
  uploadAttachment: (formData) => {
    return request.post('/attachments', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },
  deleteAttachment: (id) => request.delete(`/attachments/${id}`)
}

export const todoApi = {
  getTodos: () => request.get('/todos'),
  getTodo: (id) => request.get(`/todos/${id}`),
  createTodo: (data) => request.post('/todos', data),
  updateTodo: (id, data) => request.put(`/todos/${id}`, data),
  deleteTodo: (id) => request.delete(`/todos/${id}`)
}
