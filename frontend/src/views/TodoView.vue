<template>
  <div class="todo-view">
    <el-card>
      <template #header>
        <div class="card-header">
          <div style="display: flex; gap: 10px;">
            <el-select v-model="filterProject" placeholder="选择项目" clearable style="width: 200px;">
              <el-option
                v-for="project in projects"
                :key="project.id"
                :label="project.name"
                :value="project.id"
              />
            </el-select>
            <el-select v-model="filterStatus" placeholder="选择状态" clearable style="width: 120px;">
              <el-option label="未完成" value="pending" />
              <el-option label="已完成" value="completed" />
            </el-select>
          </div>
          <el-button type="primary" @click="showAddTodoDialog">
            <el-icon><Plus /></el-icon>
            添加待办
          </el-button>
        </div>
      </template>
      
      <el-table
        :data="filteredTodos"
        stripe
        style="width: 100%"
        @row-dblclick="showEditTodoDialog"
      >
        <el-table-column prop="title" label="标题" width="250" />
        <el-table-column prop="description" label="描述" min-width="300" show-overflow-tooltip />
        <el-table-column prop="project_name" label="所属项目" width="150" />
        <el-table-column label="状态" width="100">
          <template #default="scope">
            <el-tag :type="scope.row.status === 'completed' ? 'success' : 'warning'">
              {{ scope.row.status === 'completed' ? '已完成' : '未完成' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="assignee" label="负责人" width="100" />
        <el-table-column label="备注" min-width="200" show-overflow-tooltip>
          <template #default="scope">
            {{ scope.row.remark || '-' }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="scope">
            <el-button link type="primary" @click="showEditTodoDialog(scope.row)">编辑</el-button>
            <el-button link type="danger" @click="handleDeleteTodo(scope.row)">删除</el-button>
            <el-button link :type="scope.row.status === 'completed' ? 'warning' : 'success'" @click="toggleTodoStatus(scope.row)">
              {{ scope.row.status === 'completed' ? '标记未完成' : '标记完成' }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
    
    <!-- 添加/编辑待办对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑待办事项' : '添加待办事项'"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form :model="todoForm" label-width="80px">
        <el-form-item label="标题" required>
          <el-input v-model="todoForm.title" placeholder="请输入标题" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input
            v-model="todoForm.description"
            type="textarea"
            rows="3"
            placeholder="请输入描述"
          />
        </el-form-item>
        <el-form-item label="所属项目" required>
          <el-select v-model="todoForm.project_id" placeholder="请选择项目">
            <el-option
              v-for="project in projects"
              :key="project.id"
              :label="project.name"
              :value="project.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="todoForm.status">
            <el-radio label="pending">未完成</el-radio>
            <el-radio label="completed">已完成</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="负责人">
          <el-input v-model="todoForm.assignee" placeholder="请输入负责人" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input
            v-model="todoForm.remark"
            type="textarea"
            rows="2"
            placeholder="请输入备注"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSaveTodo">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { projectsApi, todoApi } from '@/api'

const todos = ref([])
const projects = ref([])
const dialogVisible = ref(false)
const isEdit = ref(false)
const filterProject = ref(null)
const filterStatus = ref(null)

const todoForm = ref({
  id: null,
  title: '',
  description: '',
  project_id: null,
  status: 'pending',
  assignee: '',
  remark: ''
})

const filteredTodos = computed(() => {
  let result = todos.value
  if (filterProject.value) {
    result = result.filter(todo => todo.project_id === filterProject.value)
  }
  if (filterStatus.value) {
    result = result.filter(todo => todo.status === filterStatus.value)
  }
  return result
})

const loadProjects = async () => {
  try {
    const data = await projectsApi.getProjects()
    projects.value = data
  } catch (error) {
    ElMessage.error('加载项目失败')
  }
}

const loadTodos = async () => {
  try {
    const data = await todoApi.getTodos()
    todos.value = data
  } catch (error) {
    ElMessage.error('加载待办事项失败')
  }
}

const showAddTodoDialog = () => {
  isEdit.value = false
  todoForm.value = {
    id: null,
    title: '',
    description: '',
    project_id: null,
    status: 'pending',
    assignee: '',
    remark: ''
  }
  dialogVisible.value = true
}

const showEditTodoDialog = (row) => {
  isEdit.value = true
  todoForm.value = { ...row }
  dialogVisible.value = true
}

const handleSaveTodo = async () => {
  if (!todoForm.value.title) {
    ElMessage.warning('请输入标题')
    return
  }
  if (!todoForm.value.project_id) {
    ElMessage.warning('请选择项目')
    return
  }

  try {
    if (isEdit.value) {
      await todoApi.updateTodo(todoForm.value.id, todoForm.value)
      ElMessage.success('编辑成功')
    } else {
      await todoApi.createTodo(todoForm.value)
      ElMessage.success('添加成功')
    }
    dialogVisible.value = false
    loadTodos()
  } catch (error) {
    ElMessage.error('保存失败')
  }
}

const handleDeleteTodo = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除这个待办事项吗？', '确认删除', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await todoApi.deleteTodo(row.id)
    ElMessage.success('删除成功')
    loadTodos()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

const toggleTodoStatus = async (row) => {
  try {
    const newStatus = row.status === 'completed' ? 'pending' : 'completed'
    await todoApi.updateTodo(row.id, { ...row, status: newStatus })
    ElMessage.success('状态更新成功')
    loadTodos()
  } catch (error) {
    ElMessage.error('状态更新失败')
  }
}

onMounted(() => {
  loadProjects()
  loadTodos()
})
</script>

<style scoped>
.todo-view {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

/* 响应式适配 */
@media (max-width: 1680px) {
  .todo-view {
    padding: 15px;
  }
}

@media (max-width: 1440px) {
  .todo-view {
    padding: 12px;
  }
  
  .card-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }
  
  .card-header div {
    display: flex;
    gap: 8px;
  }
}

@media (max-width: 1366px) {
  .todo-view {
    padding: 10px;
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
  .todo-view {
    padding: 8px;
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
  
  :deep(.el-dialog) {
    width: 450px !important;
  }
}

@media (max-width: 1024px) {
  .todo-view {
    padding: 6px;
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
  
  :deep(.el-dialog) {
    width: 400px !important;
  }
}
</style>