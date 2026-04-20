<template>
  <div class="members-view">
    <el-card>
      <template #header>
        <div class="card-header">
          <span class="header-title">项目人员</span>
          <div class="search-container">
            <el-input
              v-model="searchQuery"
              placeholder="搜索项目人员"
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
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>
            新增人员
          </el-button>
        </div>
      </template>

      <el-table :data="filteredMembers" style="width: 100%" v-loading="loading" :empty-text="''">
        <el-table-column label="序号" width="80">
          <template #default="{ $index }">
            {{ $index + 1 }}
          </template>
        </el-table-column>
        <el-table-column prop="name" label="姓名" width="120" />
        <el-table-column prop="email" label="邮箱" min-width="200" show-overflow-tooltip />
        <el-table-column prop="phone" label="电话" width="200" />
        <el-table-column prop="department" label="部门" min-width="160" />
        <el-table-column label="项目" min-width="200">
          <template #default="{ row }">
            <div v-if="row.projects && row.projects.length > 0">
              <el-tag
                v-for="project in row.projects"
                :key="project.id"
                :type="getStatusType(project.status)"
                size="small"
                style="margin-right: 5px; margin-bottom: 5px;"
                show-overflow-tooltip
              >
                {{ project.name }}
              </el-tag>
            </div>
            <span v-else style="color: #999;">无项目</span>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleEdit(row)">编辑</el-button>
            <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      
      <el-empty v-if="filteredMembers.length === 0 && !loading" description="暂无人员" />
    </el-card>

    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form :model="form" label-width="80px">
        <el-form-item label="姓名">
          <el-input v-model="form.name" placeholder="请输入姓名" />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="form.email" placeholder="请输入邮箱" />
        </el-form-item>
        <el-form-item label="电话">
          <el-input v-model="form.phone" placeholder="请输入电话" />
        </el-form-item>
        <el-form-item label="部门">
          <el-input v-model="form.department" placeholder="请输入部门" />
        </el-form-item>
        <el-form-item label="项目">
          <el-select v-model="selectedProjectIds" multiple placeholder="请选择项目" style="width: 100%;">
            <el-option
              v-for="project in allProjects"
              :key="project.id"
              :label="project.name"
              :value="project.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>


  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search } from '@element-plus/icons-vue'
import { membersApi, projectsApi } from '@/api'

const members = ref([])
const projects = ref([])
const allProjects = ref([])
const loading = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)
const form = ref({
  id: null,
  name: '',
  email: '',
  phone: '',
  department: ''
})
const dialogTitle = ref('')
const selectedProjectIds = ref([])

// 搜索和筛选
const searchQuery = ref('')
const selectedProjectId = ref(null)

const filteredMembers = computed(() => {
  let filtered = members.value
  
  // 按项目筛选
  if (selectedProjectId.value) {
    filtered = filtered.filter(member => 
      member.projects && member.projects.some(project => project.id === selectedProjectId.value)
    )
  }
  
  // 按搜索关键词筛选
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    filtered = filtered.filter(member => 
      member.name.toLowerCase().includes(query) || 
      (member.email && member.email.toLowerCase().includes(query)) ||
      (member.phone && member.phone.toLowerCase().includes(query)) ||
      (member.department && member.department.toLowerCase().includes(query))
    )
  }
  
  return filtered
})

const handleSearch = () => {}

const handleProjectChange = () => {}



const loadMembers = async () => {
  loading.value = true
  try {
    const membersList = await membersApi.getMembers()
    // 为每个人员加载项目信息
    for (const member of membersList) {
      try {
        member.projects = await membersApi.getMemberProjects(member.id)
      } catch (error) {
        member.projects = []
      }
    }
    members.value = membersList
  } catch (error) {
    ElMessage.error('加载人员列表失败')
  } finally {
    loading.value = false
  }
}

const loadAllProjects = async () => {
  try {
    allProjects.value = await projectsApi.getProjects()
  } catch (error) {
    ElMessage.error('加载项目列表失败')
  }
}

const getStatusType = (status) => {
  const types = {
    '项目确定': '',
    '需求实现': 'primary',
    '数据整理': 'success',
    '系统实现': 'warning',
    '用户测试': 'danger',
    '系统上线': 'info',
    '项目验收': 'success',
    '项目总结': ''
  }
  return types[status] || ''
}

const formatDate = (dateStr) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const handleAdd = () => {
  isEdit.value = false
  dialogTitle.value = '新增人员'
  form.value = { id: null, name: '', email: '', phone: '', department: '' }
  selectedProjectIds.value = []
  dialogVisible.value = true
}

const handleEdit = async (row) => {
  isEdit.value = true
  dialogTitle.value = '编辑人员'
  form.value = { ...row }
  try {
    const projects = await membersApi.getMemberProjects(row.id)
    selectedProjectIds.value = projects.map(p => p.id)
  } catch (error) {
    selectedProjectIds.value = []
  }
  dialogVisible.value = true
}



const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除该人员吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await membersApi.deleteMember(row.id)
    ElMessage.success('删除成功')
    loadMembers()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

const handleSubmit = async () => {
  if (!form.value.name) {
    ElMessage.warning('请输入姓名')
    return
  }

  try {
    let memberId
    if (isEdit.value) {
      await membersApi.updateMember(form.value.id, form.value)
      memberId = form.value.id
      ElMessage.success('更新成功')
    } else {
      const result = await membersApi.createMember(form.value)
      memberId = result.id
      ElMessage.success('创建成功')
    }

    // 处理项目关联
    if (isEdit.value) {
      // 获取当前已关联的项目
      const currentProjects = await membersApi.getMemberProjects(memberId)
      const currentProjectIds = currentProjects.map(p => p.id)
      
      // 移除不再关联的项目
      for (const pid of currentProjectIds) {
        if (!selectedProjectIds.value.includes(pid)) {
          await projectsApi.removeProjectMember(pid, memberId)
        }
      }
    }

    // 添加新关联的项目
    for (const pid of selectedProjectIds.value) {
      try {
        await projectsApi.addProjectMember(pid, { member_id: memberId })
      } catch (e) {
        // 已存在关联，忽略
      }
    }

    dialogVisible.value = false
    loadMembers()
  } catch (error) {
    ElMessage.error(isEdit.value ? '更新失败' : '创建失败')
  }
}

onMounted(() => {
  loadMembers()
  loadAllProjects()
  loadProjects()
})

const loadProjects = async () => {
  try {
    projects.value = await projectsApi.getProjects()
  } catch (error) {
    ElMessage.error('加载项目列表失败')
  }
}
</script>

<style scoped>
.members-view {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-title {
  font-size: 16px;
  font-weight: 600;
  margin-right: 12px;
}

.search-container {
  display: flex;
  align-items: center;
}

/* 响应式适配 */
@media (max-width: 1680px) {
  .members-view {
    padding: 15px;
  }
}

@media (max-width: 1440px) {
  .members-view {
    padding: 12px;
  }
  
  :deep(.el-dialog) {
    width: 550px !important;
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
}

@media (max-width: 1366px) {
  .members-view {
    padding: 10px;
  }
  
  :deep(.el-dialog) {
    width: 500px !important;
  }
  
  :deep(.el-input) {
    width: 160px !important;
  }
  
  :deep(.el-select) {
    width: 120px !important;
  }
  
  :deep(.el-table__header-wrapper th) {
    font-size: 13px;
  }
  
  :deep(.el-table__row td) {
    font-size: 12px;
  }
  
  :deep(.el-button) {
    font-size: 12px;
    padding: 5px 10px;
  }
}

@media (max-width: 1280px) {
  .members-view {
    padding: 8px;
  }
  
  :deep(.el-dialog) {
    width: 450px !important;
  }
  
  :deep(.el-input) {
    width: 140px !important;
  }
  
  :deep(.el-select) {
    width: 110px !important;
  }
  
  :deep(.el-table__header-wrapper th) {
    font-size: 12px;
  }
  
  :deep(.el-table__row td) {
    font-size: 11px;
  }
  
  :deep(.el-button) {
    font-size: 11px;
    padding: 4px 8px;
  }
  
  :deep(.el-tag) {
    font-size: 11px;
    padding: 2px 8px;
  }
}

@media (max-width: 1024px) {
  .members-view {
    padding: 6px;
  }
  
  :deep(.el-dialog) {
    width: 400px !important;
  }
  
  :deep(.el-input) {
    width: 120px !important;
  }
  
  :deep(.el-select) {
    width: 100px !important;
  }
  
  :deep(.el-table__header-wrapper th) {
    font-size: 11px;
  }
  
  :deep(.el-table__row td) {
    font-size: 10px;
  }
  
  :deep(.el-button) {
    font-size: 10px;
    padding: 3px 6px;
  }
  
  :deep(.el-tag) {
    font-size: 10px;
    padding: 1px 6px;
  }
}
</style>
