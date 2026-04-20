<template>
  <div class="groups-chat-view">
    <el-card>
      <template #header>
        <div class="card-header">
          <div class="search-container">
            <el-input
              v-model="searchQuery"
              placeholder="搜索群聊"
              clearable
              size="small"
              style="width: 200px; margin-right: 10px;"
              @input="handleSearch"
            >
              <template #prefix>
                <el-icon><Search /></el-icon>
              </template>
            </el-input>
            <el-select
              v-model="selectedProjectId"
              placeholder="选择项目"
              clearable
              size="small"
              style="width: 150px;"
              @change="handleProjectChange"
            >
              <el-option
                v-for="project in projects"
                :key="project.id"
                :label="project.name"
                :value="project.id"
              />
            </el-select>
          </div>
          <el-button type="primary" size="small" @click="showAddGroupDialog">
            <el-icon><Plus /></el-icon>
            添加群聊
          </el-button>
        </div>
      </template>
      
      <el-table :data="filteredGroupsChat" style="width: 100%" v-loading="loading" :empty-text="''">
        <el-table-column prop="name" label="群聊名称" min-width="200" />
        <el-table-column label="平台类型" width="120">
          <template #default="{ row }">
            {{ getPlatformName(row.platform) }}
          </template>
        </el-table-column>
        <el-table-column prop="project_name" label="关联项目" width="180" />
        <el-table-column label="成员数量" width="100">
          <template #default="{ row }">
            {{ row.members?.length || 0 }}
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="180">
          <template #default="{ row }">
            {{ formatDateTime(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="showEditGroupDialog(row)">编辑</el-button>
            <el-button link type="primary" size="small" @click="showAddMemberDialog(row)">添加成员</el-button>
            <el-button link type="danger" size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      
      <el-empty v-if="filteredGroupsChat.length === 0 && !loading" description="暂无群聊" />
    </el-card>
    
    <!-- 添加/编辑群聊对话框 -->
    <el-dialog v-model="groupDialogVisible" :title="isEditGroup ? '编辑群聊' : '添加群聊'" width="500px" :close-on-click-modal="false">
      <el-form :model="groupForm" label-width="100px">
        <el-form-item label="群聊名称">
          <el-input v-model="groupForm.name" placeholder="请输入群聊名称" />
        </el-form-item>
        <el-form-item label="平台类型">
          <el-select v-model="groupForm.platform" placeholder="请选择平台类型">
            <el-option label="微信" value="wechat" />
            <el-option label="QQ" value="qq" />
            <el-option label="钉钉" value="dingtalk" />
            <el-option label="飞书" value="feishu" />
          </el-select>
        </el-form-item>
        <el-form-item label="关联项目">
          <el-select v-model="groupForm.project_id" placeholder="请选择项目">
            <el-option
              v-for="project in projects"
              :key="project.id"
              :label="project.name"
              :value="project.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="groupDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSaveGroup">确定</el-button>
      </template>
    </el-dialog>
    
    <!-- 添加群聊成员对话框 -->
    <el-dialog v-model="memberDialogVisible" title="添加群聊成员" width="500px" :close-on-click-modal="false">
      <el-form :model="memberForm" label-width="100px">
        <el-form-item label="选择成员">
          <el-select v-model="memberForm.member_ids" multiple placeholder="请选择成员">
            <el-option
              v-for="member in projectMembers"
              :key="member.id"
              :label="member.name"
              :value="member.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="memberDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleAddMembers">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search } from '@element-plus/icons-vue'
import { 
  groupsChatApi, 
  projectsApi 
} from '@/api'

const groupsChat = ref([])
const projects = ref([])
const projectMembers = ref([])
const loading = ref(false)

// 搜索和筛选
const searchQuery = ref('')
const selectedProjectId = ref(null)

const filteredGroupsChat = computed(() => {
  let filtered = groupsChat.value
  
  // 按项目筛选
  if (selectedProjectId.value) {
    filtered = filtered.filter(group => group.project_id === selectedProjectId.value)
  }
  
  // 按搜索关键词筛选
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    filtered = filtered.filter(group => 
      group.name.toLowerCase().includes(query) ||
      (group.project_name && group.project_name.toLowerCase().includes(query))
    )
  }
  
  return filtered
})

const handleSearch = () => {}

const handleProjectChange = () => {}

const groupDialogVisible = ref(false)
const isEditGroup = ref(false)
const groupForm = ref({
  id: null,
  name: '',
  project_id: null
})

const memberDialogVisible = ref(false)
const memberForm = ref({
  group_id: null,
  member_ids: []
})

const loadGroupsChat = async () => {
  loading.value = true
  try {
    groupsChat.value = await groupsChatApi.getGroupsChat()
  } catch (error) {
    ElMessage.error('加载群聊失败')
  } finally {
    loading.value = false
  }
}

const loadProjects = async () => {
  try {
    projects.value = await projectsApi.getProjects()
  } catch (error) {
  }
}

const loadProjectMembers = async (projectId) => {
  try {
    projectMembers.value = await projectsApi.getProjectMembers(projectId)
  } catch (error) {
  }
}

const showAddGroupDialog = () => {
  isEditGroup.value = false
  groupForm.value = {
    id: null,
    name: '',
    platform: 'wechat',
    project_id: null
  }
  groupDialogVisible.value = true
}

const showEditGroupDialog = (group) => {
  isEditGroup.value = true
  groupForm.value = { 
    id: group.id,
    name: group.name,
    project_id: group.project_id,
    platform: group.platform,
    description: group.description
  }
  groupDialogVisible.value = true
}

const showAddMemberDialog = async (group) => {
  memberForm.value = {
    group_id: group.id,
    member_ids: []
  }
  await loadProjectMembers(group.project_id)
  memberDialogVisible.value = true
}

const handleSaveGroup = async () => {
  if (!groupForm.value.name) {
    ElMessage.warning('请输入群聊名称')
    return
  }
  
  if (!groupForm.value.project_id) {
    ElMessage.warning('请选择关联项目')
    return
  }
  
  try {
    if (isEditGroup.value) {
      await groupsChatApi.updateGroupChat(groupForm.value.id, groupForm.value)
      ElMessage.success('编辑成功')
    } else {
      await groupsChatApi.createGroupChat(groupForm.value)
      ElMessage.success('添加成功')
    }
    groupDialogVisible.value = false
    loadGroupsChat()
  } catch (error) {
    ElMessage.error('保存群聊失败')
  }
}

const handleAddMembers = async () => {
  if (!memberForm.value.member_ids.length) {
    ElMessage.warning('请选择成员')
    return
  }
  
  try {
    await groupsChatApi.addGroupMembers(memberForm.value.group_id, { member_ids: memberForm.value.member_ids })
    ElMessage.success('添加成员成功')
    memberDialogVisible.value = false
    loadGroupsChat()
  } catch (error) {
    ElMessage.error('添加成员失败')
  }
}

const handleDelete = async (group) => {
  try {
    await ElMessageBox.confirm('确定要删除这个群聊吗？', '确认删除', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    await groupsChatApi.deleteGroupChat(group.id)
    ElMessage.success('删除成功')
    loadGroupsChat()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

const formatDateTime = (dateStr) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${year}-${month}-${day} ${hours}:${minutes}`
}

const getPlatformName = (platform) => {
  const platformMap = {
    wechat: '微信',
    qq: 'QQ',
    dingtalk: '钉钉',
    feishu: '飞书'
  }
  return platformMap[platform] || platform
}

onMounted(() => {
  loadGroupsChat()
  loadProjects()
})
</script>

<style scoped>
.groups-chat-view {
  padding: 20px;
  box-sizing: border-box;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.search-container {
  display: flex;
  align-items: center;
}

/* 响应式适配 */
@media (max-width: 1680px) {
  .groups-chat-view {
    padding: 15px;
  }
}

@media (max-width: 1440px) {
  .groups-chat-view {
    padding: 12px;
  }
  
  .search-container {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  :deep(.el-input) {
    width: 180px !important;
  }
  
  :deep(.el-select) {
    width: 130px !important;
  }
  
  :deep(.el-dialog) {
    width: 450px !important;
  }
  
  :deep(.el-table__header-wrapper th) {
    font-size: 13px;
  }
  
  :deep(.el-table__row td) {
    font-size: 12px;
  }
}

@media (max-width: 1366px) {
  .groups-chat-view {
    padding: 10px;
  }
  
  .search-container {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  :deep(.el-input) {
    width: 160px !important;
  }
  
  :deep(.el-select) {
    width: 120px !important;
  }
  
  :deep(.el-dialog) {
    width: 400px !important;
  }
  
  :deep(.el-table__header-wrapper th) {
    font-size: 12px;
  }
  
  :deep(.el-table__row td) {
    font-size: 11px;
  }
  
  :deep(.el-button) {
    font-size: 12px;
    padding: 5px 10px;
  }
}

@media (max-width: 1280px) {
  .groups-chat-view {
    padding: 8px;
  }
  
  :deep(.el-input) {
    width: 140px !important;
  }
  
  :deep(.el-select) {
    width: 110px !important;
  }
  
  :deep(.el-dialog) {
    width: 380px !important;
  }
  
  :deep(.el-table__header-wrapper th) {
    font-size: 11px;
  }
  
  :deep(.el-table__row td) {
    font-size: 10px;
  }
  
  :deep(.el-button) {
    font-size: 11px;
    padding: 4px 8px;
  }
}

@media (max-width: 1024px) {
  .groups-chat-view {
    padding: 6px;
  }
  
  :deep(.el-input) {
    width: 120px !important;
  }
  
  :deep(.el-select) {
    width: 100px !important;
  }
  
  :deep(.el-dialog) {
    width: 350px !important;
  }
  
  :deep(.el-table__header-wrapper th) {
    font-size: 10px;
  }
  
  :deep(.el-table__row td) {
    font-size: 9px;
  }
  
  :deep(.el-button) {
    font-size: 10px;
    padding: 3px 6px;
  }
}
</style>