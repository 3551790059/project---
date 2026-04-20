<template>
  <div class="projects-view">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>项目列表</span>
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>
            新增项目
          </el-button>
        </div>
      </template>

      <el-table :data="projects" style="width: 100%" v-loading="loading">
        <el-table-column label="序号" width="80">
          <template #default="{ $index }">
            {{ $index + 1 }}
          </template>
        </el-table-column>
        <el-table-column label="项目名称">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleView(row)" style="padding: 0;">
              {{ row.name }}
            </el-button>
          </template>
        </el-table-column>
        <el-table-column prop="description" label="描述" show-overflow-tooltip />
        <el-table-column prop="status" label="状态" width="150">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="250" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleView(row)">详情</el-button>
            <el-button link type="primary" @click="handleEdit(row)">编辑</el-button>
            <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form :model="form" label-width="80px">
        <el-form-item label="项目名称">
          <el-input v-model="form.name" placeholder="请输入项目名称" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="3" placeholder="请输入项目描述" />
        </el-form-item>
        <el-form-item label="状态" v-if="isEdit">
          <el-select v-model="form.status" placeholder="请选择状态">
            <el-option label="项目确定" value="项目确定" />
            <el-option label="需求实现" value="需求实现" />
            <el-option label="数据整理" value="数据整理" />
            <el-option label="系统实现" value="系统实现" />
            <el-option label="用户测试" value="用户测试" />
            <el-option label="系统上线" value="系统上线" />
            <el-option label="项目验收" value="项目验收" />
            <el-option label="项目总结" value="项目总结" />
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
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { projectsApi } from '@/api'

const router = useRouter()
const projects = ref([])
const loading = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)
const form = ref({
  id: null,
  name: '',
  description: '',
  status: '项目确定'
})

const dialogTitle = ref('')

const loadProjects = async () => {
  loading.value = true
  try {
    projects.value = await projectsApi.getProjects()
  } catch (error) {
    ElMessage.error('加载项目列表失败')
  } finally {
    loading.value = false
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
  dialogTitle.value = '新增项目'
  form.value = { id: null, name: '', description: '', status: '项目确定' }
  dialogVisible.value = true
}

const handleEdit = (row) => {
  isEdit.value = true
  dialogTitle.value = '编辑项目'
  form.value = { ...row }
  dialogVisible.value = true
}

const handleView = (row) => {
  router.push(`/projects/${row.id}`)
}



const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除该项目吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await projectsApi.deleteProject(row.id)
    ElMessage.success('删除成功')
    loadProjects()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

const handleSubmit = async () => {
  if (!form.value.name) {
    ElMessage.warning('请输入项目名称')
    return
  }

  try {
    if (isEdit.value) {
      await projectsApi.updateProject(form.value.id, form.value)
      ElMessage.success('更新成功')
    } else {
      await projectsApi.createProject(form.value)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    loadProjects()
  } catch (error) {
    ElMessage.error(isEdit.value ? '更新失败' : '创建失败')
  }
}

onMounted(() => {
  loadProjects()
})
</script>

<style scoped>
.projects-view {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

/* 响应式适配 */
@media (max-width: 1680px) {
  .projects-view {
    padding: 15px;
  }
}

@media (max-width: 1440px) {
  .projects-view {
    padding: 12px;
  }
  
  :deep(.el-dialog) {
    width: 450px !important;
  }
}

@media (max-width: 1366px) {
  .projects-view {
    padding: 10px;
  }
  
  :deep(.el-dialog) {
    width: 400px !important;
  }
  
  :deep(.el-table__header-wrapper th) {
    font-size: 13px;
  }
  
  :deep(.el-table__row td) {
    font-size: 12px;
  }
}

@media (max-width: 1280px) {
  .projects-view {
    padding: 8px;
  }
  
  :deep(.el-dialog) {
    width: 380px !important;
  }
  
  :deep(.el-table__header-wrapper th) {
    font-size: 12px;
  }
  
  :deep(.el-table__row td) {
    font-size: 11px;
  }
}

@media (max-width: 1024px) {
  .projects-view {
    padding: 6px;
  }
  
  :deep(.el-dialog) {
    width: 350px !important;
  }
  
  :deep(.el-table__header-wrapper th) {
    font-size: 11px;
  }
  
  :deep(.el-table__row td) {
    font-size: 10px;
  }
  
  :deep(.el-button) {
    font-size: 11px;
    padding: 5px 10px;
  }
}
</style>
