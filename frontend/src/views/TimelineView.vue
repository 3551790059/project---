<template>
  <div class="timeline-view">
    <el-card>
      <template #header>
        <div class="card-header">
          <div class="search-container">
            <el-input
              v-model="searchQuery"
              placeholder="搜索时间线记录"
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
          <el-button type="primary" size="small" @click="showAddRecordDialog">
            <el-icon><Plus /></el-icon>
            添加记录
          </el-button>
        </div>
      </template>
      
      <div class="timeline-content">
        <el-timeline v-if="filteredRecords.length > 0">
          <el-timeline-item
            v-for="record in filteredRecords"
            :key="record.id"
            :timestamp="formatDateTime(record.event_time)"
            placement="top"
          >
          <el-card>
            <div class="record-header">
              <span class="record-title">{{ record.title }}</span>
              <div class="record-meta">
                <el-tag v-if="record.project_name" size="small" type="info">{{ record.project_name }}</el-tag>
                <el-tag v-if="record.group_name" size="small" type="success">{{ record.group_name }}</el-tag>
              </div>
            </div>
            <div v-if="record.content" class="record-content">{{ record.content }}</div>
            
            <div v-if="record.members && record.members.length > 0" class="record-members">
              <span class="label">参与人员：</span>
              <el-tag v-for="member in record.members" :key="member.id" size="small" style="margin-right: 5px;">
                {{ member.name }}
              </el-tag>
            </div>
            
            <!-- <div v-if="record.tags && record.tags.length > 0" class="record-tags">
              <span class="label">标签：</span>
              <el-tag v-for="tag in record.tags" :key="tag.id" size="small" :style="{ backgroundColor: tag.color, borderColor: tag.color }">
                {{ tag.name }}
              </el-tag>
            </div>
             -->
            <div v-if="record.attachments && record.attachments.length > 0" class="record-attachments">
              <span class="label">附件：</span>
              <div class="attachment-list">
                <span
                  v-for="attachment in record.attachments"
                  :key="attachment.id"
                  class="attachment-item"
                  @click="handlePreviewAttachment(attachment)"
                >
                  <el-icon><Document /></el-icon>
                  {{ attachment.file_name }}
                </span>
              </div>
            </div>
            
            <div class="record-actions">
              <el-button link type="primary" size="small" @click="showEditRecordDialog(record)">编辑</el-button>
              <el-button link type="danger" size="small" @click="handleDeleteRecord(record)">删除</el-button>
            </div>
          </el-card>
          </el-timeline-item>
        </el-timeline>
        
        <el-empty v-else description="暂无时间线记录" />
      </div>
      
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[15, 20, 25, 30]"
          layout="total, sizes, prev, pager, next"
          :total="filteredRecords.length"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>
    
    <!-- 添加/编辑记录对话框 -->
    <el-dialog v-model="recordDialogVisible" :title="isEditRecord ? '编辑记录' : '添加记录'" width="700px" :close-on-click-modal="false">
      <el-form :model="recordForm" label-width="100px">
        <el-form-item label="标题">
          <el-input v-model="recordForm.title" placeholder="请输入标题" />
        </el-form-item>
        <el-form-item label="内容">
          <el-input v-model="recordForm.content" type="textarea" :rows="4" placeholder="请输入内容" />
        </el-form-item>
        <el-form-item label="发生时间">
          <el-date-picker
            v-model="recordForm.event_time"
            type="datetime"
            placeholder="选择发生时间"
            format="YYYY-MM-DD HH:mm:ss"
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </el-form-item>
        <el-form-item label="关联项目">
          <el-select v-model="recordForm.project_id" placeholder="请选择项目" clearable>
            <el-option
              v-for="project in projects"
              :key="project.id"
              :label="project.name"
              :value="project.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="关联群聊">
          <el-select v-model="recordForm.group_id" placeholder="请选择群聊" clearable>
            <el-option
              v-for="group in filteredGroupsChat"
              :key="group.id"
              :label="group.name"
              :value="group.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="参与人员">
          <el-select v-model="recordForm.member_ids" multiple placeholder="请选择参与人员">
            <el-option
              v-for="member in projectMembers"
              :key="member.id"
              :label="member.name"
              :value="member.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="附件">
          <div class="attachment-upload-container">
            <el-upload
              :auto-upload="false"
              :show-file-list="true"
              :on-change="handleAttachmentChange"
              :on-remove="handleAttachmentRemove"
              :file-list="uploadAttachments"
              :show-preview="false"
              multiple
              :disabled="false"
            >
              <el-button type="primary">选择文件</el-button>
            </el-upload>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="recordDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitRecord">确定</el-button>
      </template>
    </el-dialog>
    
    <!-- 附件预览对话框 -->
    <el-dialog v-model="previewDialogVisible" title="文件预览" width="80%" top="5vh" :close-on-click-modal="false">
      <div v-if="previewFileData" class="preview-content">
        <div v-if="isImageFile" class="image-preview">
          <img :src="previewFileData.file_data" />
        </div>
        <div v-else-if="isExcelFile" class="excel-viewer-container">
          <div class="excel-toolbar">
            <div class="excel-info">
              <el-icon><Document /></el-icon>
              <span class="excel-sheet-name">{{ excelSheetName }}</span>
            </div>
          </div>
          <div class="excel-table-container" id="excel-table-wrapper">
            <table class="excel-table" id="excel-preview-table">
            </table>
          </div>
        </div>
        <div v-else-if="isPdfFile" class="pdf-preview">
          <div class="pdf-container">
            <div class="pdf-actions">
              <el-button type="primary" @click="handleDownloadFile(previewFileData)">
                <el-icon><Download /></el-icon>
                下载PDF
              </el-button>
              <el-button @click="openPdfInNewTab">
                <el-icon><TopRight /></el-icon>
                新标签页打开
              </el-button>
            </div>
            <div class="pdf-viewer">
              <iframe 
                :src="previewFileData.file_data" 
                class="pdf-iframe"
              ></iframe>
            </div>
          </div>
        </div>
        <div v-else-if="isPptFile" class="ppt-preview">
          <div class="ppt-container">
            <div class="ppt-actions">
              <el-button type="primary" @click="handleDownloadFile(previewFileData)">
                <el-icon><Download /></el-icon>
                下载PPT
              </el-button>
              <el-button @click="openPptInNewTab">
                <el-icon><TopRight /></el-icon>
                在浏览器中打开
              </el-button>
            </div>
            <div class="ppt-viewer">
              <VueOfficePptx 
                :src="pptxArrayBuffer" 
                style="height: 100%; width: 100%;"
                @rendered="handlePptxRendered"
                @error="handlePptxError"
              />
            </div>
          </div>
        </div>
        <div v-else-if="isDocxFile" class="docx-preview">
          <div class="docx-container">
            <div class="docx-toolbar">
              <div class="docx-info">
                <el-icon><Document /></el-icon>
                <span>{{ previewFileData.file_name }}</span>
              </div>
            </div>
            <div class="docx-content" id="docx-preview-container"></div>
          </div>
        </div>
        <div v-else-if="isMarkdownFile" class="markdown-preview">
          <div class="markdown-container">
            <div class="markdown-toolbar">
              <div class="markdown-info">
                <el-icon><Document /></el-icon>
                <span>{{ previewFileData.file_name }}</span>
              </div>
            </div>
            <div class="markdown-content" v-html="renderedMarkdown"></div>
          </div>
        </div>
        <div v-else-if="isTextFile" class="text-preview">
          <div class="text-container">
            <div class="text-toolbar">
              <div class="text-info">
                <el-icon><Document /></el-icon>
                <span>{{ previewFileData.file_name }}</span>
              </div>
            </div>
            <div class="text-content">{{ textContent }}</div>
          </div>
        </div>
        <div v-else class="other-preview">
          <el-icon style="font-size: 64px; color: #909399; margin-bottom: 20px;"><QuestionFilled /></el-icon>
          <p style="font-size: 16px; color: #666; margin-bottom: 20px;">该文件类型不支持预览</p>
          <el-button type="primary" @click="handleDownloadFile(previewFileData)">
            <el-icon><Download /></el-icon>
            下载文件
          </el-button>
        </div>
      </div>
      <template #footer>
        <div style="text-align: left;">
          <el-tag size="small">{{ previewFileData?.file_name }}</el-tag>
        </div>
        <div>
          <el-button @click="previewDialogVisible = false">关闭</el-button>
          <el-button type="primary" @click="handleDownloadFile(previewFileData)">
            <el-icon><Download /></el-icon>
            下载
          </el-button>
        </div>
      </template>
    </el-dialog>
    

  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Document, Search, WarningFilled, Download, TopRight, QuestionFilled } from '@element-plus/icons-vue'
import * as XLSX from 'xlsx'
import MarkdownIt from 'markdown-it'
import { renderAsync } from 'docx-preview'
import VueOfficePptx from '@vue-office/pptx'
import { 
  projectsApi, 
  groupsChatApi, 
  timelineRecordsApi,
  attachmentsApi 
} from '@/api'

const router = useRouter()
const projects = ref([])
const timelineRecords = ref([])
const groupsChat = ref([])
const projectMembers = ref([])
const loading = ref(false)

// 搜索和筛选
const searchQuery = ref('')
const selectedProjectId = ref(null)

// 分页相关
const currentPage = ref(1)
const pageSize = ref(15)

const filteredRecords = computed(() => {
  let filtered = timelineRecords.value
  
  // 按项目筛选
  if (selectedProjectId.value) {
    filtered = filtered.filter(record => record.project_id === selectedProjectId.value)
  }
  
  // 按搜索关键词筛选
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    filtered = filtered.filter(record => 
      record.title.toLowerCase().includes(query) || 
      (record.content && record.content.toLowerCase().includes(query)) ||
      (record.project_name && record.project_name.toLowerCase().includes(query)) ||
      (record.group_name && record.group_name.toLowerCase().includes(query)) ||
      (record.members && record.members.some(member => member.name.toLowerCase().includes(query)))

    )
  }
  
  return filtered
})

const filteredGroupsChat = computed(() => {
  if (!recordForm.value.project_id) {
    return []
  }
  return groupsChat.value.filter(group => group.project_id === parseInt(recordForm.value.project_id))
})

const recordDialogVisible = ref(false)
const isEditRecord = ref(false)
const initializingRecordForm = ref(false)
const recordForm = ref({
  title: '',
  content: '',
  event_time: '',
  project_id: null,
  group_id: null,
  member_ids: [],

})
const uploadAttachments = ref([])
const currentRecordId = ref(null)

const previewDialogVisible = ref(false)
const previewFileData = ref(null)
const excelSheetName = ref('Sheet1')
const renderedMarkdown = ref('')
const textContent = ref('')
const pptxArrayBuffer = ref(null)

const isImageFile = computed(() => {
  if (!previewFileData.value) return false
  return previewFileData.value.file_type.startsWith('image/')
})

const isExcelFile = computed(() => {
  if (!previewFileData.value) return false
  const name = previewFileData.value.file_name.toLowerCase()
  return name.endsWith('.xlsx') || name.endsWith('.xls') || name.endsWith('.csv')
})

const isPdfFile = computed(() => {
  if (!previewFileData.value) return false
  return previewFileData.value.file_name.toLowerCase().endsWith('.pdf')
})

const isPptFile = computed(() => {
  if (!previewFileData.value) return false
  const name = previewFileData.value.file_name.toLowerCase()
  return name.endsWith('.pptx') || name.endsWith('.ppt')
})

const isDocxFile = computed(() => {
  if (!previewFileData.value) return false
  const name = previewFileData.value.file_name.toLowerCase()
  return name.endsWith('.docx') || name.endsWith('.doc')
})

const isMarkdownFile = computed(() => {
  if (!previewFileData.value) return false
  const name = previewFileData.value.file_name.toLowerCase()
  return name.endsWith('.md') || name.endsWith('.markdown')
})

const isTextFile = computed(() => {
  if (!previewFileData.value) return false
  const name = previewFileData.value.file_name.toLowerCase()
  return name.endsWith('.txt') || name.endsWith('.rtf') || name.endsWith('.log')
})

const md = new MarkdownIt()

const loadProjects = async () => {
  loading.value = true
  try {
    projects.value = await projectsApi.getProjects()
  } catch (error) {
    ElMessage.error('加载项目失败')
  } finally {
    loading.value = false
  }
}

const loadGroupsChat = async () => {
  try {
    groupsChat.value = await groupsChatApi.getGroupsChat()
  } catch (error) {
  }
}

const loadProjectMembers = async (projectId) => {
  try {
    projectMembers.value = await projectsApi.getProjectMembers(projectId)
  } catch (error) {
  }
}

const loadTimelineRecords = async () => {
  try {
    const data = await timelineRecordsApi.getTimelineRecords()
    timelineRecords.value = data
  } catch (error) {
    ElMessage.error(error?.response?.data?.error || '加载时间线记录失败')
  }
}

const handleSearch = () => {
  currentPage.value = 1
}

const handleProjectChange = () => {
  currentPage.value = 1
}

const handleSizeChange = (val) => {
  pageSize.value = val
  currentPage.value = 1
}

const handleCurrentChange = (val) => {
  currentPage.value = val
}

const showAddRecordDialog = () => {
  isEditRecord.value = false
  recordForm.value = {
    title: '',
    content: '',
    event_time: '',
    project_id: null,
    group_id: null,
    member_ids: [],
  
  }
  uploadAttachments.value = []
  currentRecordId.value = null
  recordDialogVisible.value = true
}

const showEditRecordDialog = async (record) => {
  isEditRecord.value = true
  initializingRecordForm.value = true
  recordForm.value = {
    title: record.title,
    content: record.content,
    event_time: record.event_time,
    project_id: record.project_id,
    group_id: record.group_id,
    member_ids: record.members?.map(m => m.id) || [],

  }
  
  // 将现有附件转换为上传列表格式
  const existingAttachments = record.attachments || []
  uploadAttachments.value = existingAttachments.map(attachment => ({
    name: attachment.file_name,
    uid: attachment.id,
    status: 'success',
    url: attachment.file_data
  }))
  
  currentRecordId.value = record.id
  if (record.project_id) {
    await loadProjectMembers(record.project_id)
  } else {
    projectMembers.value = []
  }
  initializingRecordForm.value = false
  recordDialogVisible.value = true
}

const handleAttachmentChange = (file, fileList) => {
  uploadAttachments.value = fileList
}

const handleAttachmentRemove = (file, fileList) => {
  uploadAttachments.value = fileList
}

const handlePreviewAttachment = async (attachment) => {
  try {
    previewFileData.value = await attachmentsApi.getAttachment(attachment.id)
    previewDialogVisible.value = true
    nextTick(() => {
      renderFilePreview()
    })
  } catch (error) {
    ElMessage.error('加载文件失败')
  }
}

const renderFilePreview = () => {
  if (!previewFileData.value) return

  if (isExcelFile.value) {
    renderExcelPreview()
  } else if (isDocxFile.value) {
    renderDocxPreview()
  } else if (isMarkdownFile.value) {
    renderMarkdownPreview()
  } else if (isTextFile.value) {
    renderTextPreview()
  } else if (isPptFile.value) {
    renderPptxPreview()
  }
}

const renderExcelPreview = () => {
  const tableElement = document.getElementById('excel-preview-table')
  if (!tableElement || !previewFileData.value) return
  
  try {
    const base64Data = previewFileData.value.file_data.split(',')[1]
    const binaryString = atob(base64Data)
    const bytes = new Uint8Array(binaryString.length)
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i)
    }
    
    const workbook = XLSX.read(bytes, { type: 'array' })
    const firstSheetName = workbook.SheetNames[0]
    excelSheetName.value = firstSheetName
    const worksheet = workbook.Sheets[firstSheetName]
    
    const range = XLSX.utils.decode_range(worksheet['!ref'])
    
    let html = ''
    
    html += '<thead><tr class="excel-row-header">'
    html += '<th class="excel-cell excel-corner"></th>'
    for (let c = range.s.c; c <= range.e.c; c++) {
      const colName = XLSX.utils.encode_col(c)
      html += `<th class="excel-cell excel-col-header">${colName}</th>`
    }
    html += '</tr></thead>'
    
    html += '<tbody>'
    for (let r = range.s.r; r <= range.e.r; r++) {
      html += '<tr class="excel-row">'
      html += `<td class="excel-cell excel-row-header">${r + 1}</td>`
      
      for (let c = range.s.c; c <= range.e.c; c++) {
        const cellAddress = XLSX.utils.encode_cell({ r, c })
        const cell = worksheet[cellAddress]
        let cellValue = ''
        
        if (cell) {
          if (cell.w) {
            cellValue = cell.w
          } else if (cell.v !== undefined) {
            cellValue = cell.v
          }
        }
        
        html += `<td class="excel-cell excel-data-cell">${cellValue}</td>`
      }
      html += '</tr>'
    }
    html += '</tbody>'
    
    tableElement.innerHTML = html
  } catch (error) {
    tableElement.innerHTML = `
      <tr>
        <td style="padding: 60px; text-align: center;">
          <el-icon style="font-size: 48px; color: #f56c6c; margin-bottom: 16px;"><WarningFilled /></el-icon>
          <p style="color: #909399; margin-bottom: 16px;">Excel文件预览失败</p>
          <el-button type="primary" @click="handleDownloadFile(previewFileData.value)">
            <el-icon><Download /></el-icon>
            下载文件
          </el-button>
        </td>
      </tr>
    `
  }
}

const renderDocxPreview = async () => {
  const container = document.getElementById('docx-preview-container')
  if (!container || !previewFileData.value) return
  
  try {
    const base64Data = previewFileData.value.file_data.split(',')[1]
    const binaryString = atob(base64Data)
    const bytes = new Uint8Array(binaryString.length)
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i)
    }
    
    const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })
    await renderAsync(blob, container, null, {
      className: 'docx-doc',
      inWrapper: true,
      ignoreWidth: false,
      ignoreHeight: false,
      ignoreFonts: false,
      breakPages: true,
      ignoreLastRenderedPageBreak: true,
      experimental: false,
      trimXmlDeclaration: true,
      useBase64URL: false,
      useMathMLPolyfill: false
    })
  } catch (error) {
    container.innerHTML = `
      <div style="padding: 60px; text-align: center;">
        <el-icon style="font-size: 48px; color: #f56c6c; margin-bottom: 16px;"><WarningFilled /></el-icon>
        <p style="color: #909399; margin-bottom: 16px;">Word文件预览失败</p>
        <el-button type="primary" @click="handleDownloadFile(previewFileData.value)">
          <el-icon><Download /></el-icon>
          下载文件
        </el-button>
      </div>
    `
  }
}

const renderMarkdownPreview = () => {
  if (!previewFileData.value) return
  
  try {
    const base64Data = previewFileData.value.file_data.split(',')[1]
    const binaryString = atob(base64Data)
    const textContent = binaryString
    renderedMarkdown.value = md.render(textContent)
  } catch (error) {
    renderedMarkdown.value = `
      <div style="padding: 60px; text-align: center;">
        <el-icon style="font-size: 48px; color: #f56c6c; margin-bottom: 16px;"><WarningFilled /></el-icon>
        <p style="color: #909399; margin-bottom: 16px;">Markdown文件预览失败</p>
        <el-button type="primary" @click="handleDownloadFile(previewFileData.value)">
          <el-icon><Download /></el-icon>
          下载文件
        </el-button>
      </div>
    `
  }
}

const renderTextPreview = () => {
  if (!previewFileData.value) return
  
  try {
    const base64Data = previewFileData.value.file_data.split(',')[1]
    const binaryString = atob(base64Data)
    const bytes = new Uint8Array(binaryString.length)
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i)
    }
    
    try {
      textContent.value = new TextDecoder('utf-8').decode(bytes)
    } catch (e) {
      try {
        textContent.value = new TextDecoder('gbk').decode(bytes)
      } catch (e2) {
        try {
          textContent.value = new TextDecoder('gb2312').decode(bytes)
        } catch (e3) {
          textContent.value = new TextDecoder('latin1').decode(bytes)
        }
      }
    }
  } catch (error) {
    textContent.value = '文本文件预览失败，请下载查看'
  }
}

const renderPptxPreview = () => {
  if (!previewFileData.value) return
  
  try {
    const base64Data = previewFileData.value.file_data.split(',')[1]
    const binaryString = atob(base64Data)
    const bytes = new Uint8Array(binaryString.length)
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i)
    }
    pptxArrayBuffer.value = bytes.buffer
  } catch (error) {
    ElMessage.error('PPT文件预览失败')
    pptxArrayBuffer.value = null
  }
}

const handlePptxRendered = () => {
  console.log('PPT文件渲染完成')
}

const handlePptxError = (error) => {
  console.error('PPT文件渲染失败:', error)
  ElMessage.error('PPT文件预览失败，请下载查看')
}

const handleDownloadFile = (fileData) => {
  if (!fileData) return
  
  const link = document.createElement('a')
  link.href = fileData.file_data
  link.download = fileData.file_name
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

const openPdfInNewTab = () => {
  if (!previewFileData.value) return
  const newWindow = window.open('', '_blank')
  if (newWindow) {
    newWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${previewFileData.value.file_name}</title>
          <style>
            body, html { margin: 0; padding: 0; height: 100%; overflow: hidden; }
            iframe { width: 100%; height: 100%; border: none; }
          </style>
        </head>
        <body>
          <iframe src="${previewFileData.value.file_data}"></iframe>
        </body>
      </html>
    `)
    newWindow.document.close()
  }
}

const openPptInNewTab = () => {
  if (!previewFileData.value) return
  window.open(previewFileData.value.file_data, '_blank')
}

const handleSubmitRecord = async () => {
  if (!recordForm.value.title) {
    ElMessage.warning('请输入标题')
    return
  }
  
  if (!recordForm.value.event_time) {
    ElMessage.warning('请选择发生时间')
    return
  }
  
  try {
    const dataToSubmit = { ...recordForm.value }
    
    if (dataToSubmit.project_id) {
      dataToSubmit.project_id = parseInt(dataToSubmit.project_id)
    }
    if (dataToSubmit.group_id) {
      dataToSubmit.group_id = parseInt(dataToSubmit.group_id)
    }
    
    // 转换member_ids为数字数组
    if (dataToSubmit.member_ids && dataToSubmit.member_ids.length > 0) {
      dataToSubmit.member_ids = dataToSubmit.member_ids.map(id => parseInt(id))
    }
    
    let recordId = currentRecordId.value
    
    if (isEditRecord.value) {
      // 获取当前保留的附件ID列表（状态为success的附件）
      const retainedAttachmentIds = uploadAttachments.value
        .filter(file => file.status === 'success' && file.uid)
        .map(file => parseInt(file.uid))
      
      // 将保留的附件ID列表添加到提交数据中
      dataToSubmit.retained_attachment_ids = retainedAttachmentIds
      
      await timelineRecordsApi.updateTimelineRecord(recordId, dataToSubmit)
      ElMessage.success('更新成功')
    } else {
      const result = await timelineRecordsApi.createTimelineRecord(dataToSubmit)
      recordId = result.id
      ElMessage.success('创建成功')
    }
    
    // 上传附件（编辑时保留原有附件，只上传新选择的文件）
    for (const file of uploadAttachments.value) {
      if (file.raw) { // 只上传新选择的文件（有raw属性的是新文件）
        const formData = new FormData()
        formData.append('file', file.raw)
        formData.append('record_id', recordId)
        await attachmentsApi.uploadAttachment(formData)
      }
    }
    
    recordDialogVisible.value = false
    loadTimelineRecords()
  } catch (error) {
    ElMessage.error(error?.response?.data?.error || (isEditRecord.value ? '更新失败' : '创建失败'))
  }
}

const handleDeleteRecord = async (record) => {
  try {
    await ElMessageBox.confirm('确定要删除这条记录吗？', '确认删除', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    await timelineRecordsApi.deleteTimelineRecord(record.id)
    ElMessage.success('删除成功')
    loadTimelineRecords()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}



const formatDate = (dateStr) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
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

onMounted(() => {
  loadProjects()
  loadGroupsChat()
  loadTimelineRecords()
})

watch(() => recordForm.value.project_id, async (newProjectId, oldProjectId) => {
  if (initializingRecordForm.value) return
  if (newProjectId === oldProjectId) return

  // 用户主动切换项目时才重置人员和群聊选择
  recordForm.value.member_ids = []
  recordForm.value.group_id = null

  if (newProjectId) {
    await loadProjectMembers(newProjectId)
  } else {
    projectMembers.value = []
  }
})

</script>

<style scoped>
.timeline-view {
  padding: 20px;
  box-sizing: border-box;
  height: calc(100vh - 80px);
  overflow: hidden;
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

.timeline-view :deep(.el-card) {
  height: 100%;
  display: flex;
  flex-direction: column;
  border-radius: 12px;
  border: none;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.08);
}




.timeline-view :deep(.el-card__body) {
  flex: 1;
  overflow-y: auto;
  padding: 0;
  background: #f8f9fa;
  display: flex;
  flex-direction: column;
}

.timeline-content {
  padding: 20px;
  flex: 1;
  overflow-y: auto;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
  padding: 0 20px 20px 20px;
}

.timeline-view :deep(.el-upload-list) {
  height: 80px;
  overflow-y: auto;
}

.timeline-view :deep(.el-timeline-item__timestamp) {
  color: #909399;
  font-size: 13px;
  font-weight: 500;
}

.timeline-view :deep(.el-timeline-item__wrapper) {
  padding-bottom: 24px;
}

.timeline-view :deep(.el-timeline-item__tail) {
  border-left: 2px solid #e4e7ed;
}



.timeline-view :deep(.el-card) .el-card {
  border-radius: 12px;
  border: none;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  transition: all 0.3s ease;
  overflow: hidden;
}

.timeline-view :deep(.el-card) .el-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.12);
}

.timeline-view :deep(.el-card) .el-card .el-card__body {
  padding: 20px;
  background: white;
}

.record-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 2px solid #f0f2f5;
}

.record-title {
  font-size: 18px;
  font-weight: 600;
  color: #1a1a1a;
}

.record-meta {
  display: flex;
  gap: 8px;
}

.record-content {
  font-size: 14px;
  color: #4a4a4a;
  margin-bottom: 20px;
  line-height: 1.8;
}

.record-members,
.record-tags,
.record-attachments {
  margin-bottom: 20px;
  display: flex;
  align-items: flex-start;
  flex-wrap: wrap;
}

.label {
  font-size: 13px;
  color: #8c8c8c;
  margin-right: 12px;
  min-width: 70px;
  font-weight: 500;
}

.attachment-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  flex: 1;
}

.attachment-item {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  background-color: #f5f7fa;
  border-radius: 4px;
  cursor: pointer;
  font-size: 13px;
  color: #409eff;
  border: 1px solid #e4e7ed;
  transition: all 0.3s;
}

.attachment-item:hover {
  background-color: #ecf5ff;
  border-color: #c6e2ff;
}

.record-actions {
  text-align: right;
  padding-top: 16px;
  border-top: 2px solid #f0f2f5;
  margin-top: 8px;
}

.record-actions .el-button {
  font-weight: 500;
}

.preview-content {
  max-height: 70vh;
  overflow-y: auto;
}

.image-preview img {
  max-width: 100%;
  height: auto;
}

.excel-viewer-container {
  display: flex;
  flex-direction: column;
  height: 60vh;
  background: #fff;
}

.excel-toolbar {
  display: flex;
  align-items: center;
  padding: 8px 16px;
  background: #f7f8fa;
  border-bottom: 1px solid #e5e6eb;
}

.excel-info {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #4e5969;
  font-size: 14px;
}

.excel-sheet-name {
  font-weight: 500;
}

.excel-table-container {
  flex: 1;
  overflow: auto;
  position: relative;
}

.excel-table {
  border-collapse: collapse;
  font-size: 13px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  table-layout: fixed;
  min-width: 100%;
}

.excel-cell {
  border: 1px solid #e5e6eb;
  padding: 6px 8px;
  min-width: 80px;
  max-width: 300px;
  height: 32px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: middle;
  box-sizing: border-box;
}

.excel-corner {
  background: #f7f8fa;
  position: sticky;
  left: 0;
  top: 0;
  z-index: 30;
  min-width: 50px;
  width: 50px;
}

.excel-col-header {
  background: #f7f8fa;
  color: #4e5969;
  font-weight: 500;
  text-align: center;
  position: sticky;
  top: 0;
  z-index: 20;
  min-width: 80px;
}

.excel-row-header {
  background: #f7f8fa;
  color: #4e5969;
  font-weight: 500;
  text-align: center;
  position: sticky;
  left: 0;
  z-index: 10;
  min-width: 50px;
  width: 50px;
}

.excel-data-cell {
  background: #ffffff;
  color: #1d2129;
  text-align: left;
}

.excel-row:hover .excel-data-cell {
  background: #f7f8fa;
}

.pdf-preview {
  padding: 20px;
}

.pdf-container {
  display: flex;
  flex-direction: column;
  height: 60vh;
}

.pdf-actions {
  display: flex;
  gap: 10px;
  margin-bottom: 16px;
}

.pdf-viewer {
  flex: 1;
  border: 1px solid #e5e6eb;
  border-radius: 4px;
  overflow: hidden;
}

.pdf-iframe {
  width: 100%;
  height: 100%;
}

.ppt-preview {
  padding: 20px;
}

.ppt-container {
  display: flex;
  flex-direction: column;
  height: 60vh;
}

.ppt-actions {
  display: flex;
  gap: 10px;
  margin-bottom: 16px;
}

.ppt-viewer {
  flex: 1;
  border: 1px solid #e5e6eb;
  border-radius: 4px;
  overflow: hidden;
}

.ppt-iframe {
  width: 100%;
  height: 100%;
}

.docx-preview {
  padding: 20px;
}

.docx-container {
  display: flex;
  flex-direction: column;
  height: 60vh;
}

.docx-toolbar {
  display: flex;
  align-items: center;
  padding: 8px 16px;
  background: #f7f8fa;
  border-bottom: 1px solid #e5e6eb;
  margin-bottom: 16px;
}

.docx-info {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #4e5969;
  font-size: 14px;
}

.docx-content {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  background: #fff;
  border: 1px solid #e5e6eb;
  border-radius: 4px;
}

.markdown-preview {
  padding: 20px;
}

.markdown-container {
  display: flex;
  flex-direction: column;
  height: 60vh;
}

.markdown-toolbar {
  display: flex;
  align-items: center;
  padding: 8px 16px;
  background: #f7f8fa;
  border-bottom: 1px solid #e5e6eb;
  margin-bottom: 16px;
}

.markdown-info {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #4e5969;
  font-size: 14px;
}

.markdown-content {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  background: #fff;
  border: 1px solid #e5e6eb;
  border-radius: 4px;
  line-height: 1.6;
}

.markdown-content h1,
.markdown-content h2,
.markdown-content h3,
.markdown-content h4,
.markdown-content h5,
.markdown-content h6 {
  margin-top: 24px;
  margin-bottom: 16px;
  font-weight: 600;
}

.markdown-content p {
  margin-bottom: 16px;
}

.markdown-content code {
  background-color: #f6f8fa;
  padding: 2px 4px;
  border-radius: 3px;
  font-family: Consolas, Monaco, 'Andale Mono', monospace;
}

.markdown-content pre {
  background-color: #f6f8fa;
  padding: 16px;
  border-radius: 4px;
  overflow-x: auto;
  margin-bottom: 16px;
}

.markdown-content ul,
.markdown-content ol {
  padding-left: 24px;
  margin-bottom: 16px;
}

.markdown-content a {
  color: #409EFF;
  text-decoration: none;
}

.markdown-content a:hover {
  text-decoration: underline;
}

.text-preview {
  padding: 20px;
}

.text-container {
  display: flex;
  flex-direction: column;
  height: 60vh;
}

.text-toolbar {
  display: flex;
  align-items: center;
  padding: 8px 16px;
  background: #f7f8fa;
  border-bottom: 1px solid #e5e6eb;
  margin-bottom: 16px;
}

.text-info {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #4e5969;
  font-size: 14px;
}

.text-content {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  background: #fff;
  border: 1px solid #e5e6eb;
  border-radius: 4px;
  font-family: Consolas, Monaco, 'Andale Mono', monospace;
  line-height: 1.6;
  white-space: pre-wrap;
}

.other-preview {
  padding: 60px;
  text-align: center;
}

/* 响应式适配 */
@media (max-width: 1680px) {
  .timeline-view {
    padding: 15px;
  }
  
  .timeline-content {
    padding: 15px;
  }
  
  .pagination-container {
    padding: 0 15px 15px 15px;
    margin-top: 15px;
  }
}

@media (max-width: 1440px) {
  .timeline-view {
    padding: 12px;
  }
  
  .timeline-content {
    padding: 12px;
  }
  
  .pagination-container {
    padding: 0 12px 12px 12px;
    margin-top: 12px;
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
  
  .record-title {
    font-size: 16px;
  }
  
  .record-content {
    font-size: 13px;
  }
  
  :deep(.el-dialog) {
    width: 650px !important;
  }
}

@media (max-width: 1366px) {
  .timeline-view {
    padding: 10px;
  }
  
  .timeline-content {
    padding: 10px;
  }
  
  .pagination-container {
    padding: 0 10px 10px 10px;
    margin-top: 10px;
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
  
  .record-title {
    font-size: 15px;
  }
  
  .record-content {
    font-size: 12px;
  }
  
  .record-members,
  .record-tags,
  .record-attachments {
    margin-bottom: 15px;
  }
  
  .label {
    font-size: 12px;
    min-width: 60px;
  }
  
  .attachment-item {
    font-size: 12px;
    padding: 3px 6px;
  }
  
  :deep(.el-dialog) {
    width: 600px !important;
  }
  
  :deep(.el-button) {
    font-size: 12px;
    padding: 5px 10px;
  }
  
  .preview-content {
    max-height: 60vh;
  }
  
  .pdf-container, .ppt-container, .excel-viewer-container, .docx-container, .markdown-container, .text-container {
    height: 50vh;
  }
}

@media (max-width: 1280px) {
  .timeline-view {
    padding: 8px;
  }
  
  .timeline-content {
    padding: 8px;
  }
  
  .pagination-container {
    padding: 0 8px 8px 8px;
    margin-top: 8px;
  }
  
  :deep(.el-input) {
    width: 140px !important;
  }
  
  :deep(.el-select) {
    width: 110px !important;
  }
  
  .record-title {
    font-size: 14px;
  }
  
  .record-content {
    font-size: 11px;
  }
  
  .record-members,
  .record-tags,
  .record-attachments {
    margin-bottom: 12px;
  }
  
  .label {
    font-size: 11px;
    min-width: 50px;
  }
  
  .attachment-item {
    font-size: 11px;
    padding: 2px 4px;
  }
  
  :deep(.el-dialog) {
    width: 550px !important;
  }
  
  :deep(.el-button) {
    font-size: 11px;
    padding: 4px 8px;
  }
  
  .preview-content {
    max-height: 55vh;
  }
  
  .pdf-container, .ppt-container, .excel-viewer-container, .docx-container, .markdown-container, .text-container {
    height: 45vh;
  }
  
  .excel-table {
    font-size: 11px;
  }
  
  .excel-cell {
    padding: 4px 6px;
    min-width: 60px;
    max-width: 200px;
    height: 28px;
  }
}

@media (max-width: 1024px) {
  .timeline-view {
    padding: 6px;
  }
  
  .timeline-content {
    padding: 6px;
  }
  
  .pagination-container {
    padding: 0 6px 6px 6px;
    margin-top: 6px;
  }
  
  :deep(.el-input) {
    width: 120px !important;
  }
  
  :deep(.el-select) {
    width: 100px !important;
  }
  
  .record-title {
    font-size: 13px;
  }
  
  .record-content {
    font-size: 10px;
  }
  
  .record-members,
  .record-tags,
  .record-attachments {
    margin-bottom: 10px;
  }
  
  .label {
    font-size: 10px;
    min-width: 45px;
  }
  
  .attachment-item {
    font-size: 10px;
    padding: 2px 4px;
  }
  
  :deep(.el-dialog) {
    width: 500px !important;
  }
  
  :deep(.el-button) {
    font-size: 10px;
    padding: 3px 6px;
  }
  
  .preview-content {
    max-height: 50vh;
  }
  
  .pdf-container, .ppt-container, .excel-viewer-container, .docx-container, .markdown-container, .text-container {
    height: 40vh;
  }
  
  .excel-table {
    font-size: 10px;
  }
  
  .excel-cell {
    padding: 3px 4px;
    min-width: 50px;
    max-width: 150px;
    height: 24px;
  }
  
  :deep(.el-timeline-item__timestamp) {
    font-size: 11px;
  }
}
</style>
