<template>
  <div class="issues-view">
    <el-card class="issues-card">
      <template #header>
        <div class="card-header">
          <div class="search-container">
            <el-input
              v-model="searchQuery"
              placeholder="搜索问题"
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
              style="width: 150px; margin-right: 10px;"
              @change="handleProjectChange"
            >
              <el-option
                v-for="project in projects"
                :key="project.id"
                :label="project.name"
                :value="project.id"
              />
            </el-select>
            <el-select
              v-model="selectedPriority"
              placeholder="优先级"
              clearable
              size="small"
              style="width: 100px; margin-right: 10px;"
              @change="handleFilterChange"
            >
              <el-option label="低" value="low" />
              <el-option label="中" value="medium" />
              <el-option label="高" value="high" />
            </el-select>
            <el-select
              v-model="selectedIsResolved"
              placeholder="是否解决"
              clearable
              size="small"
              style="width: 100px; margin-right: 10px;"
              @change="handleFilterChange"
            >
              <el-option label="未解决" value="false" />
              <el-option label="已解决" value="true" />
            </el-select>
          </div>
          <div class="button-container">
            <el-button v-if="selectedIssues.length > 0" type="danger" size="small" @click="handleBatchDelete">
              <el-icon><Delete /></el-icon>
              批量删除
            </el-button>
            <el-button type="warning" size="small" @click="showImportDialog">
              <el-icon><Upload /></el-icon>
              导入数据
            </el-button>
            <el-button type="success" size="small" @click="showExportDialog">
              <el-icon><Download /></el-icon>
              导出数据
            </el-button>
            <el-button type="primary" size="small" @click="showAddIssueDialog">
              <el-icon><Plus /></el-icon>
              添加问题
            </el-button>
          </div>
        </div>
      </template>
      
      <div class="card-body">
        <div class="table-wrapper">
          <el-table :data="issues" style="width: 100%" v-loading="issuesLoading" :empty-text="''" @selection-change="handleSelectionChange">
            <el-table-column type="selection" width="55" />
            <el-table-column prop="description" label="问题描述" min-width="200" show-overflow-tooltip />
            <el-table-column prop="proposer" label="提出人" width="120" />
            <el-table-column label="提出日期" width="120">
              <template #default="{ row }">
                {{ row.propose_date ? formatDate(row.propose_date) : '-' }}
              </template>
            </el-table-column>
            <el-table-column prop="priority" label="优先级" width="100">
              <template #default="{ row }">
                <el-tag :type="getPriorityType(row.priority)">{{ getPriorityName(row.priority) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="是否开发处理" width="120">
              <template #default="{ row }">
                <div v-if="row.is_development_process" class="status-circle status-checked">
                  <el-icon style="color: #67c23a; font-size: 18px;">
                    <CircleCheckFilled />
                  </el-icon>
                </div>
                <div v-else class="status-circle status-unchecked">
                  <div class="circle-empty"></div>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="是否解决" width="100">
              <template #default="{ row }">
                <el-tag :type="row.is_resolved ? 'success' : 'danger'" size="small">
                  {{ row.is_resolved ? '已解决' : '未解决' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="solution" label="问题解决对策" min-width="200" show-overflow-tooltip />
            <el-table-column prop="verifier" label="验证人" width="120" />
            <el-table-column prop="project_name" label="项目" width="150" />
            <el-table-column label="操作" width="320" fixed="right">
              <template #default="{ row }">
                <div class="issue-actions">
                  <div class="attachment-button-container">
                    <el-button link type="primary" @click="showIssueAttachments(row)">查看附件</el-button>
                    <span v-if="row.attachments && row.attachments.length > 0" class="attachment-count">({{ row.attachments.length }})</span>
                  </div>
                  <el-button link :type="row.is_resolved ? 'info' : 'success'" @click="toggleIssueResolved(row)">
                    {{ row.is_resolved ? '取消解决' : '标记解决' }}
                  </el-button>
                  <el-button link type="primary" @click="showEditIssueDialog(row)">编辑</el-button>
                  <el-button link type="danger" @click="handleDeleteIssue(row)">删除</el-button>
                </div>
              </template>
            </el-table-column>
          </el-table>
          
          <el-empty v-if="issues.length === 0 && !issuesLoading" description="暂无问题" />
        </div>
        
        <div class="pagination-container">
          <el-pagination
            v-model:current-page="currentPage"
            v-model:page-size="pageSize"
            :page-sizes="[15, 20, 25, 30]"
            layout="total, sizes, prev, pager, next"
            :total="total"
            @size-change="handleSizeChange"
            @current-change="handleCurrentChange"
          />
        </div>
      </div>
    </el-card>
    
    <!-- 添加/编辑问题对话框 -->
    <el-dialog v-model="issueDialogVisible" :title="isEditIssue ? '编辑问题' : '添加问题'" width="600px" :close-on-click-modal="false">
      <el-form :model="issueForm" label-width="120px">
        <el-form-item label="关联项目">
          <el-select v-model="issueForm.project_id" placeholder="请选择项目">
            <el-option
              v-for="project in projects"
              :key="project.id"
              :label="project.name"
              :value="project.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="问题描述">
          <el-input v-model="issueForm.description" type="textarea" :rows="3" placeholder="请输入问题描述" />
        </el-form-item>
        <el-form-item label="提出人">
          <el-input v-model="issueForm.proposer" placeholder="请输入提出人" />
        </el-form-item>
        <el-form-item label="提出日期">
          <el-date-picker v-model="issueForm.propose_date" type="date" placeholder="请选择提出日期" format="YYYY-MM-DD" value-format="YYYY-MM-DD" />
        </el-form-item>
        <el-form-item label="优先级">
          <el-select v-model="issueForm.priority" placeholder="请选择优先级">
            <el-option label="低" value="low" />
            <el-option label="中" value="medium" />
            <el-option label="高" value="high" />
          </el-select>
        </el-form-item>
        <el-form-item label="是否开发处理">
          <el-radio-group v-model="issueForm.is_development_process">
            <el-radio :value="true">
              是
            </el-radio>
            <el-radio :value="false">
              否
            </el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="是否解决">
          <el-radio-group v-model="issueForm.is_resolved">
            <el-radio :value="true">
              已解决
            </el-radio>
            <el-radio :value="false">
              未解决
            </el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="问题解决对策">
          <el-input v-model="issueForm.solution" type="textarea" :rows="3" placeholder="请输入问题解决对策" />
        </el-form-item>
        <el-form-item label="验证人">
          <el-input v-model="issueForm.verifier" placeholder="请输入验证人" />
        </el-form-item>
        <el-form-item label="附件">
          <div class="attachment-upload-container">
            <el-upload
              :auto-upload="false"
              :show-file-list="true"
              :on-change="handleIssueAttachmentChange"
              :on-remove="handleIssueAttachmentRemove"
              :file-list="issueUploadAttachments"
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
        <el-button @click="issueDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSaveIssue">确定</el-button>
      </template>
    </el-dialog>
    
    <!-- 导出数据对话框 -->
    <el-dialog v-model="exportDialogVisible" title="导出数据（按照实际勾选顺序来进行排序）" width="500px" :close-on-click-modal="false">
      <el-form label-width="120px">
        <el-form-item label="选择字段">
          <el-checkbox-group v-model="selectedFields">
            <el-checkbox v-for="field in exportFields" :key="field.value" :label="field.value">{{ field.label }}</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="exportDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleExport">导出</el-button>
      </template>
    </el-dialog>
    
    <!-- 导入数据对话框 -->
    <el-dialog v-model="importDialogVisible" title="导入数据" width="900px" :close-on-click-modal="false">
      <el-alert
        title="导入说明"
        type="info"
        :closable="false"
        style="margin-bottom: 20px;"
      >
        <p>1. 选择一个项目作为导入目标</p>
        <p>2. 选择Excel文件导入，只要Excel中的字段在系统中存在即可</p>
        <p>3. 支持的字段：问题描述、提出人、提出日期、优先级、是否开发处理、是否解决、问题解决对策、验证人</p>
      </el-alert>
      
      <el-form label-width="120px">
        <el-form-item label="选择项目">
          <el-select v-model="importProjectId" placeholder="请选择项目" style="width: 100%;">
            <el-option
              v-for="project in projects"
              :key="project.id"
              :label="project.name"
              :value="project.id"
            />
          </el-select>
        </el-form-item>
        
        <el-form-item label="选择文件">
          <el-upload
            ref="importUploadRef"
            :auto-upload="false"
            :show-file-list="true"
            :limit="1"
            accept=".xlsx,.xls"
            :on-change="handleImportFileChange"
            :on-remove="handleImportFileRemove"
          >
            <el-button type="primary">选择Excel文件</el-button>
            <template #tip>
              <div class="el-upload__tip">仅支持 .xlsx 和 .xls 格式</div>
            </template>
          </el-upload>
        </el-form-item>
        
        <el-form-item label="识别的字段" v-if="detectedFields.length > 0">
          <el-tag v-for="field in detectedFields" :key="field" style="margin-right: 8px; margin-bottom: 4px;">
            {{ getFieldLabel(field) }}
          </el-tag>
        </el-form-item>
        
        <el-form-item label="数据预览" v-if="previewData.length > 0">
          <div class="import-preview-container">
            <el-table :data="previewData" style="width: 100%;" height="300">
              <el-table-column 
                v-for="field in detectedFields" 
                :key="field"
                :prop="field"
                :label="getFieldLabel(field)"
                width="150"
                show-overflow-tooltip
              />
            </el-table>
          </div>
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="resetImportDialog">取消</el-button>
        <el-button type="primary" @click="handleImport" :disabled="!importProjectId || previewData.length === 0 || importing">
          {{ importing ? '导入中...' : '导入' }}
        </el-button>
      </template>
    </el-dialog>
    
    <!-- 查看附件对话框 -->
    <el-dialog v-model="viewIssueAttachmentsDialogVisible" title="查看附件" width="600px" :close-on-click-modal="false">
      <div class="issue-attachments-list">
        <div v-if="viewIssueAttachments.length > 0">
          <div v-for="attachment in viewIssueAttachments" :key="attachment.id" class="issue-attachment-item">
            <div class="attachment-info">
              <el-icon><Document /></el-icon>
              <span>{{ attachment.file_name }}</span>
            </div>
            <div class="attachment-actions">
              <el-button link type="primary" size="small" @click="handlePreviewIssueAttachment(attachment)">预览</el-button>
              <el-button link type="primary" size="small" @click="handleDownloadIssueAttachment(attachment)">下载</el-button>
              <el-button link type="danger" size="small" @click="handleDeleteIssueAttachment(attachment)">删除</el-button>
            </div>
          </div>
        </div>
        <el-empty v-else description="暂无附件" />
      </div>
      <template #footer>
        <el-button @click="viewIssueAttachmentsDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>
    
    <!-- 附件预览对话框 -->
    <el-dialog v-model="issuePreviewDialogVisible" title="文件预览" width="80%" top="5vh" :close-on-click-modal="false">
      <div v-if="issuePreviewFileData" class="preview-content">
        <div v-if="issueIsImageFile" class="image-preview">
          <img :src="issuePreviewFileData.file_data" />
        </div>
        <div v-else-if="issueIsExcelFile" class="excel-viewer-container">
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
        <div v-else-if="issueIsPdfFile" class="pdf-preview">
          <div class="pdf-container">
            <div class="pdf-actions">
              <el-button type="primary" @click="handleDownloadIssueFile">
                <el-icon><Download /></el-icon>
                下载PDF
              </el-button>
              <el-button @click="openIssuePdfInNewTab">
                <el-icon><TopRight /></el-icon>
                新标签页打开
              </el-button>
            </div>
            <div class="pdf-viewer">
              <iframe 
                :src="issuePreviewFileData.file_data" 
                class="pdf-iframe"
              ></iframe>
            </div>
          </div>
        </div>
        <div v-else-if="issueIsPptFile" class="ppt-preview">
          <div class="ppt-container">
            <div class="ppt-actions">
              <el-button type="primary" @click="handleDownloadIssueFile">
                <el-icon><Download /></el-icon>
                下载PPT
              </el-button>
              <el-button @click="openIssuePptInNewTab">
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
        <div v-else-if="issueIsDocxFile" class="docx-preview">
          <div class="docx-container">
            <div class="docx-toolbar">
              <div class="docx-info">
                <el-icon><Document /></el-icon>
                <span>{{ issuePreviewFileData.file_name }}</span>
              </div>
            </div>
            <div class="docx-content" id="docx-preview-container"></div>
          </div>
        </div>
        <div v-else-if="issueIsMarkdownFile" class="markdown-preview">
          <div class="markdown-container">
            <div class="markdown-toolbar">
              <div class="markdown-info">
                <el-icon><Document /></el-icon>
                <span>{{ issuePreviewFileData.file_name }}</span>
              </div>
            </div>
            <div class="markdown-content" v-html="renderedMarkdown"></div>
          </div>
        </div>
        <div v-else-if="issueIsTextFile" class="text-preview">
          <div class="text-container">
            <div class="text-toolbar">
              <div class="text-info">
                <el-icon><Document /></el-icon>
                <span>{{ issuePreviewFileData.file_name }}</span>
              </div>
            </div>
            <div class="text-content">{{ textContent }}</div>
          </div>
        </div>
        <div v-else class="other-preview">
          <el-icon style="font-size: 64px; color: #909399; margin-bottom: 20px;"><QuestionFilled /></el-icon>
          <p style="font-size: 16px; color: #666; margin-bottom: 20px;">该文件类型不支持预览</p>
          <el-button type="primary" @click="handleDownloadIssueFile">
            <el-icon><Download /></el-icon>
            下载文件
          </el-button>
        </div>
      </div>
      <template #footer>
        <div style="text-align: left;">
          <el-tag size="small">{{ issuePreviewFileData?.file_name }}</el-tag>
        </div>
        <div>
          <el-button @click="issuePreviewDialogVisible = false">关闭</el-button>
          <el-button type="primary" @click="handleDownloadIssueFile" v-if="issuePreviewFileData">
            <el-icon><Download /></el-icon>
            下载
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick, watch } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus, Search, Document, WarningFilled, Download, TopRight, QuestionFilled, CircleCheckFilled, Close, Upload, Delete } from '@element-plus/icons-vue';
import * as XLSX from 'xlsx';
import MarkdownIt from 'markdown-it';
import { renderAsync } from 'docx-preview';
import VueOfficePptx from '@vue-office/pptx';
import { projectsApi, projectIssuesApi, attachmentsApi } from '@/api';

const router = useRouter();
const projects = ref([]);
const issues = ref([]);
const loading = ref(false);
const issuesLoading = ref(false);

const searchQuery = ref('');
const selectedProjectId = ref(null);
const selectedPriority = ref(null);
const selectedIsResolved = ref(null);

const currentPage = ref(1);
const pageSize = ref(15);
const total = ref(0);
const selectedIssues = ref([]);

const EXPORT_FIELDS_KEY = 'issues_export_fields';
const exportDialogVisible = ref(false);
const defaultFields = ['description', 'proposer', 'propose_date', 'priority', 'is_development_process', 'is_resolved', 'solution', 'verifier', 'project_name'];
const savedFields = localStorage.getItem(EXPORT_FIELDS_KEY);
// 过滤掉可能存在的旧字段（如title）
const filteredSavedFields = savedFields ? JSON.parse(savedFields).filter(field => field !== 'title') : defaultFields;
const selectedFields = ref(filteredSavedFields);
const exportFields = [
  { label: '问题描述', value: 'description' },
  { label: '提出人', value: 'proposer' },
  { label: '提出日期', value: 'propose_date' },
  { label: '优先级', value: 'priority' },
  { label: '是否开发处理', value: 'is_development_process' },
  { label: '是否解决', value: 'is_resolved' },
  { label: '问题解决对策', value: 'solution' },
  { label: '验证人', value: 'verifier' },
  { label: '项目', value: 'project_name' }
];

watch(selectedFields, (newVal) => {
  localStorage.setItem(EXPORT_FIELDS_KEY, JSON.stringify(newVal));
});

// 导入相关变量
const importDialogVisible = ref(false);
const importProjectId = ref(null);
const importUploadRef = ref(null);
const detectedFields = ref([]);
const previewData = ref([]);
const importing = ref(false);

// 字段映射表：中文表头 -> 英文字段名
const fieldMapping = {
  '问题描述': 'description',
  '提出人': 'proposer',
  '提出日期': 'propose_date',
  '优先级': 'priority',
  '是否开发处理': 'is_development_process',
  '是否解决': 'is_resolved',
  '问题解决对策': 'solution',
  '验证人': 'verifier'
};

// 搜索功能由后端处理，不再需要前端过滤
// const filteredIssues = computed(() => {
//   let filtered = issues.value;
//   
//   if (selectedProjectId.value) {
//     filtered = filtered.filter(issue => issue.project_id === selectedProjectId.value);
//   }
//   
//   if (selectedPriority.value) {
//     filtered = filtered.filter(issue => issue.priority === selectedPriority.value);
//   }
//   
//   if (searchQuery.value) {
//     const query = searchQuery.value.toLowerCase();
//     filtered = filtered.filter(issue => 
//       (issue.description && issue.description.toLowerCase().includes(query)) || 
//       (issue.proposer && issue.proposer.toLowerCase().includes(query)) ||
//       (issue.solution && issue.solution.toLowerCase().includes(query)) ||
//       (issue.verifier && issue.verifier.toLowerCase().includes(query)) ||
//       (issue.project_name && issue.project_name.toLowerCase().includes(query))
//     );
//   }
//   
//   return filtered;
// });

// 分页由后端处理，不再需要前端分页
// const paginatedIssues = computed(() => {
//   const start = (currentPage.value - 1) * pageSize.value;
//   const end = start + pageSize.value;
//   return filteredIssues.value.slice(start, end);
// });

const issueDialogVisible = ref(false);
const isEditIssue = ref(false);
const issueForm = ref({
  id: null,
  project_id: null,
  description: '',
  proposer: '',
  propose_date: '',
  priority: 'medium',
  is_development_process: false,
  is_resolved: false,
  solution: '',
  verifier: ''
});
const issueUploadAttachments = ref([]);
const currentIssueAttachments = ref([]);

const viewIssueAttachmentsDialogVisible = ref(false);
const viewIssueAttachments = ref([]);

const issuePreviewDialogVisible = ref(false);
const issuePreviewFileData = ref(null);
const excelSheetName = ref('Sheet1');
const renderedMarkdown = ref('');
const textContent = ref('');
const pptxArrayBuffer = ref(null);

const issueIsImageFile = computed(() => {
  if (!issuePreviewFileData.value) return false;
  const fileName = issuePreviewFileData.value.file_name.toLowerCase();
  const mimeType = issuePreviewFileData.value.file_type?.toLowerCase() || '';
  return fileName.match(/\.(jpg|jpeg|png|gif|bmp|webp)$/) || 
         mimeType.startsWith('image/');
});

const issueIsExcelFile = computed(() => {
  if (!issuePreviewFileData.value) return false;
  const name = issuePreviewFileData.value.file_name.toLowerCase();
  return name.endsWith('.xlsx') || name.endsWith('.xls') || name.endsWith('.csv');
});

const issueIsPdfFile = computed(() => {
  if (!issuePreviewFileData.value) return false;
  return issuePreviewFileData.value.file_name.toLowerCase().endsWith('.pdf');
});

const issueIsPptFile = computed(() => {
  if (!issuePreviewFileData.value) return false;
  const name = issuePreviewFileData.value.file_name.toLowerCase();
  return name.endsWith('.pptx') || name.endsWith('.ppt');
});

const issueIsDocxFile = computed(() => {
  if (!issuePreviewFileData.value) return false;
  const name = issuePreviewFileData.value.file_name.toLowerCase();
  return name.endsWith('.docx') || name.endsWith('.doc');
});

const issueIsMarkdownFile = computed(() => {
  if (!issuePreviewFileData.value) return false;
  const name = issuePreviewFileData.value.file_name.toLowerCase();
  return name.endsWith('.md') || name.endsWith('.markdown');
});

const issueIsTextFile = computed(() => {
  if (!issuePreviewFileData.value) return false;
  const name = issuePreviewFileData.value.file_name.toLowerCase();
  return name.endsWith('.txt') || name.endsWith('.rtf') || name.endsWith('.log');
});

const md = new MarkdownIt();

const loadProjects = async () => {
  loading.value = true;
  try {
    projects.value = await projectsApi.getProjects();
  } catch (error) {
    ElMessage.error('加载项目失败');
  } finally {
    loading.value = false;
  }
};

const loadIssues = async () => {
  issuesLoading.value = true;
  try {
    const response = await projectIssuesApi.getProjectIssues({
      page: currentPage.value,
      pageSize: pageSize.value,
      project_id: selectedProjectId.value,
      priority: selectedPriority.value,
      is_resolved: selectedIsResolved.value,
      search: searchQuery.value
    });
    issues.value = response.data || [];
    total.value = response.total || 0;
  } catch (error) {
    ElMessage.error(error?.response?.data?.error || '加载问题列表失败');
  } finally {
    issuesLoading.value = false;
  }
};

const handleSearch = () => {
  currentPage.value = 1;
  loadIssues();
};

const handleProjectChange = () => {
  currentPage.value = 1;
  loadIssues();
};

const handleFilterChange = () => {
  currentPage.value = 1;
  loadIssues();
};

const handleSelectionChange = (selection) => {
  selectedIssues.value = selection;
};

const toggleIssueResolved = async (issue) => {
  try {
    await projectIssuesApi.updateProjectIssue(issue.id, {
      ...issue,
      is_resolved: !issue.is_resolved
    });
    ElMessage.success(issue.is_resolved ? '已标记为未解决' : '已标记为已解决');
    loadIssues();
  } catch (error) {
    ElMessage.error('操作失败');
  }
};

const handleBatchDelete = async () => {
  if (selectedIssues.value.length === 0) return;
  
  try {
    await ElMessageBox.confirm(
      `确定要删除选中的 ${selectedIssues.value.length} 个问题吗？`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    );
    
    loading.value = true;
    
    for (const issue of selectedIssues.value) {
      await projectIssuesApi.deleteProjectIssue(issue.id);
    }
    
    ElMessage.success(`成功删除 ${selectedIssues.value.length} 个问题`);
    selectedIssues.value = [];
    loadIssues();
    
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('批量删除失败');
    }
  } finally {
    loading.value = false;
  }
};

const showExportDialog = () => {
  exportDialogVisible.value = true;
};

const handleExport = () => {
  if (selectedFields.value.length === 0) {
    ElMessage.warning('请至少选择一个字段');
    return;
  }
  
  const data = issues.value.map(issue => {
    const row = {};
    selectedFields.value.forEach(field => {
      let value = issue[field];
      if (field === 'priority') {
        value = getPriorityName(value);
      } else if (field === 'is_development_process' || field === 'is_resolved') {
        value = value ? '是' : '否';
      } else if (field === 'propose_date') {
        value = formatDate(value);
      }
      const fieldLabel = exportFields.find(f => f.value === field)?.label || field;
      row[fieldLabel] = value || '';
    });
    return row;
  });
  
  let fileName = '';
  if (selectedProjectId.value) {
    const selectedProject = projects.value.find(p => p.id === selectedProjectId.value);
    fileName = `${selectedProject?.name || '项目'}问题数据`;
  } else {
    fileName = '全部项目问题数据';
  }
  const dateStr = new Date().toISOString().split('T')[0];
  
  // 确保数据按选中的字段顺序导出
  const orderedData = data.map(row => {
    const orderedRow = {};
    selectedFields.value.forEach(field => {
      const fieldLabel = exportFields.find(f => f.value === field)?.label || field;
      orderedRow[fieldLabel] = row[fieldLabel] || '';
    });
    return orderedRow;
  });
  
  // 创建工作表，保持原始数据顺序
  const worksheet = XLSX.utils.json_to_sheet(orderedData, { header: Object.keys(orderedData[0] || {}) });
  
  // 自动调整列宽
  const columnHeaders = Object.keys(orderedData[0] || {});
  const columnWidths = columnHeaders.map(header => {
    // 计算每列的最大宽度
    let maxLength = header.length;
    orderedData.forEach(row => {
      const cellValue = row[header] || '';
      const cellLength = String(cellValue).length;
      if (cellLength > maxLength) {
        maxLength = cellLength;
      }
    });
    // 设置列宽（Excel的列宽单位，1单位约等于一个字符宽度）
    return { wch: Math.min(maxLength + 4, 60) }; // 最大宽度限制为60，增加更多缓冲区
  });
  
  // 应用列宽设置
  if (columnWidths.length > 0) {
    worksheet['!cols'] = columnWidths;
  }
  
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, '问题数据');
  XLSX.writeFile(workbook, `${fileName}_${dateStr}.xlsx`);
  
  exportDialogVisible.value = false;
  ElMessage.success('导出成功');
};

// 导入相关函数
const showImportDialog = () => {
  importDialogVisible.value = true;
};

const resetImportDialog = () => {
  importDialogVisible.value = false;
  importProjectId.value = null;
  detectedFields.value = [];
  previewData.value = [];
  importing.value = false;
  if (importUploadRef.value) {
    importUploadRef.value.clearFiles();
  }
};

const getFieldLabel = (fieldValue) => {
  const field = exportFields.find(f => f.value === fieldValue);
  return field ? field.label : fieldValue;
};

const parseExcel = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        resolve(jsonData);
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsArrayBuffer(file);
  });
};

const normalizeField = (field) => {
  if (!field) return null;
  const trimmed = String(field).trim();
  // 直接匹配
  if (fieldMapping[trimmed]) {
    return fieldMapping[trimmed];
  }
  // 检查是否已经是英文字段名
  if (Object.values(fieldMapping).includes(trimmed)) {
    return trimmed;
  }
  return null;
};

const handleImportFileChange = async (file) => {
  try {
    const excelData = await parseExcel(file.raw);
    if (excelData.length < 1) {
      ElMessage.warning('Excel文件为空');
      return;
    }

    // 第一行为表头
    const headers = excelData[0];
    // 识别匹配的字段
    const fields = [];
    const headerMap = {}; // 列索引 -> 字段名
    
    headers.forEach((header, index) => {
      const normalizedField = normalizeField(header);
      if (normalizedField) {
        fields.push(normalizedField);
        headerMap[index] = normalizedField;
      }
    });

    if (fields.length === 0) {
      ElMessage.warning('未识别到匹配的字段，请检查Excel表头');
      return;
    }

    detectedFields.value = fields;

    // 解析数据（最多显示50行预览）
    const data = [];
    for (let i = 1; i < excelData.length && i <= 50; i++) {
      const row = excelData[i];
      if (!row || row.every(cell => !cell)) continue;

      const rowData = {};
      row.forEach((cell, index) => {
        if (headerMap[index]) {
          let value = cell;
          
          // 特殊字段处理
          if (headerMap[index] === 'priority') {
            if (typeof value === 'string') {
              value = value.trim();
              if (value === '高' || value === 'high') value = 'high';
              else if (value === '中' || value === 'medium') value = 'medium';
              else if (value === '低' || value === 'low') value = 'low';
            }
          }
          
          if (headerMap[index] === 'is_development_process') {
            if (typeof value === 'string') {
              value = value.trim();
              value = value === '是' || value === 'true' || value === '1' || value === true;
            } else {
              value = !!value;
            }
          }
          
          if (headerMap[index] === 'propose_date' && value) {
            if (value instanceof Date) {
              const year = value.getFullYear();
              const month = String(value.getMonth() + 1).padStart(2, '0');
              const day = String(value.getDate()).padStart(2, '0');
              value = `${year}-${month}-${day}`;
            } else if (typeof value === 'number') {
              // Excel日期序号转日期
              const date = new Date((value - 25569) * 86400 * 1000);
              const year = date.getFullYear();
              const month = String(date.getMonth() + 1).padStart(2, '0');
              const day = String(date.getDate()).padStart(2, '0');
              value = `${year}-${month}-${day}`;
            }
          }
          
          rowData[headerMap[index]] = value;
        }
      });
      
      if (Object.keys(rowData).length > 0) {
        data.push(rowData);
      }
    }

    previewData.value = data;
    ElMessage.success(`成功识别 ${fields.length} 个字段，${data.length} 条数据`);
    
  } catch (error) {
    console.error('解析Excel失败:', error);
    ElMessage.error('解析Excel失败，请检查文件格式');
  }
};

const handleImportFileRemove = () => {
  detectedFields.value = [];
  previewData.value = [];
};

const handleImport = async () => {
  if (!importProjectId.value) {
    ElMessage.warning('请选择项目');
    return;
  }
  if (previewData.value.length === 0) {
    ElMessage.warning('请先选择并解析Excel文件');
    return;
  }

  try {
    await ElMessageBox.confirm(
      `确定要导入 ${previewData.value.length} 条数据到项目中吗？`,
      '确认导入',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    );

    importing.value = true;

    // 批量导入
    const result = await projectIssuesApi.batchImportProjectIssues({
      project_id: importProjectId.value,
      issues: previewData.value
    });

    // 安全访问返回数据
    const responseData = result?.data || result;
    const successCount = responseData?.successCount || 0;
    const failCount = responseData?.failCount !== undefined ? responseData.failCount : previewData.value.length - successCount;

    ElMessage.success(`导入完成！成功 ${successCount} 条，失败 ${failCount} 条`);
    resetImportDialog();
    loadIssues();
    
  } catch (error) {
    if (error !== 'cancel') {
      console.error('导入失败:', error);
      ElMessage.error(error?.response?.data?.error || '导入失败');
    }
  } finally {
    importing.value = false;
  }
};

const handleIssueAttachmentChange = (file, fileList) => {
  issueUploadAttachments.value = fileList;
};

const handleIssueAttachmentRemove = (file, fileList) => {
  issueUploadAttachments.value = fileList;
};

const handlePreviewIssueAttachment = async (attachment) => {
  try {
    const data = await attachmentsApi.getAttachment(attachment.id);
    issuePreviewFileData.value = data;
    issuePreviewDialogVisible.value = true;
    nextTick(() => {
      renderFilePreview();
    });
  } catch (error) {
    ElMessage.error('获取附件详情失败');
  }
};

const handleDeleteIssueAttachment = async (attachment) => {
  try {
    await ElMessageBox.confirm('确定要删除这个附件吗？', '确认删除', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });
    
    await attachmentsApi.deleteAttachment(attachment.id);
    currentIssueAttachments.value = currentIssueAttachments.value.filter(a => a.id !== attachment.id);
    viewIssueAttachments.value = viewIssueAttachments.value.filter(a => a.id !== attachment.id);
    issueUploadAttachments.value = issueUploadAttachments.value.filter(file => file.uid !== attachment.id);
    await loadIssues();
    ElMessage.success('删除成功');
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败');
    }
  }
};

const showIssueAttachments = (issue) => {
  viewIssueAttachments.value = issue.attachments || [];
  viewIssueAttachmentsDialogVisible.value = true;
};

const handleDownloadIssueAttachment = (attachment) => {
  const link = document.createElement('a');
  link.href = attachment.file_data;
  link.download = attachment.file_name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

const handleDownloadIssueFile = () => {
  if (!issuePreviewFileData.value) return;
  
  const link = document.createElement('a');
  link.href = issuePreviewFileData.value.file_data;
  link.download = issuePreviewFileData.value.file_name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

const renderFilePreview = () => {
  if (!issuePreviewFileData.value) return;

  if (issueIsExcelFile.value) {
    renderExcelPreview();
  } else if (issueIsDocxFile.value) {
    renderDocxPreview();
  } else if (issueIsMarkdownFile.value) {
    renderMarkdownPreview();
  } else if (issueIsTextFile.value) {
    renderTextPreview();
  } else if (issueIsPptFile.value) {
    renderPptxPreview();
  }
};

const renderExcelPreview = () => {
  const tableElement = document.getElementById('excel-preview-table');
  if (!tableElement || !issuePreviewFileData.value) return;
  
  try {
    const base64Data = issuePreviewFileData.value.file_data.split(',')[1];
    const binaryString = atob(base64Data);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    const workbook = XLSX.read(bytes, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    excelSheetName.value = firstSheetName;
    const worksheet = workbook.Sheets[firstSheetName];
    
    const range = XLSX.utils.decode_range(worksheet['!ref']);
    
    let html = '';
    
    html += '<thead><tr class="excel-row-header">';
    html += '<th class="excel-cell excel-corner"></th>';
    for (let c = range.s.c; c <= range.e.c; c++) {
      const colName = XLSX.utils.encode_col(c);
      html += `<th class="excel-cell excel-col-header">${colName}</th>`;
    }
    html += '</tr></thead>';
    
    html += '<tbody>';
    for (let r = range.s.r; r <= range.e.r; r++) {
      html += '<tr class="excel-row">';
      html += `<td class="excel-cell excel-row-header">${r + 1}</td>`;
      
      for (let c = range.s.c; c <= range.e.c; c++) {
        const cellAddress = XLSX.utils.encode_cell({ r, c });
        const cell = worksheet[cellAddress];
        let cellValue = '';
        
        if (cell) {
          if (cell.w) {
            cellValue = cell.w;
          } else if (cell.v !== undefined) {
            cellValue = cell.v;
          }
        }
        
        html += `<td class="excel-cell excel-data-cell">${cellValue}</td>`;
      }
      html += '</tr>';
    }
    html += '</tbody>';
    
    tableElement.innerHTML = html;
  } catch (error) {
    tableElement.innerHTML = `
      <tr>
        <td style="padding: 60px; text-align: center;">
          <el-icon style="font-size: 48px; color: #f56c6c; margin-bottom: 16px;"><WarningFilled /></el-icon>
          <p style="color: #909399; margin-bottom: 16px;">Excel文件预览失败</p>
          <el-button type="primary" @click="handleDownloadIssueFile">
            <el-icon><Download /></el-icon>
            下载文件
          </el-button>
        </td>
      </tr>
    `;
  }
};

const renderDocxPreview = async () => {
  const container = document.getElementById('docx-preview-container');
  if (!container || !issuePreviewFileData.value) return;
  
  try {
    const base64Data = issuePreviewFileData.value.file_data.split(',')[1];
    const binaryString = atob(base64Data);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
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
    });
  } catch (error) {
    container.innerHTML = `
      <div style="padding: 60px; text-align: center;">
        <el-icon style="font-size: 48px; color: #f56c6c; margin-bottom: 16px;"><WarningFilled /></el-icon>
        <p style="color: #909399; margin-bottom: 16px;">Word文件预览失败</p>
        <el-button type="primary" @click="handleDownloadIssueFile">
          <el-icon><Download /></el-icon>
          下载文件
        </el-button>
      </div>
    `;
  }
};

const renderMarkdownPreview = () => {
  if (!issuePreviewFileData.value) return;
  
  try {
    const base64Data = issuePreviewFileData.value.file_data.split(',')[1];
    const binaryString = atob(base64Data);
    const textContent = binaryString;
    renderedMarkdown.value = md.render(textContent);
  } catch (error) {
    renderedMarkdown.value = `
      <div style="padding: 60px; text-align: center;">
        <el-icon style="font-size: 48px; color: #f56c6c; margin-bottom: 16px;"><WarningFilled /></el-icon>
        <p style="color: #909399; margin-bottom: 16px;">Markdown文件预览失败</p>
        <el-button type="primary" @click="handleDownloadIssueFile">
          <el-icon><Download /></el-icon>
          下载文件
        </el-button>
      </div>
    `;
  }
};

const renderTextPreview = () => {
  if (!issuePreviewFileData.value) return;
  
  try {
    const base64Data = issuePreviewFileData.value.file_data.split(',')[1];
    const binaryString = atob(base64Data);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    try {
      textContent.value = new TextDecoder('utf-8').decode(bytes);
    } catch (e) {
      try {
        textContent.value = new TextDecoder('gbk').decode(bytes);
      } catch (e2) {
        try {
          textContent.value = new TextDecoder('gb2312').decode(bytes);
        } catch (e3) {
          textContent.value = new TextDecoder('latin1').decode(bytes);
        }
      }
    }
  } catch (error) {
    textContent.value = '文本文件预览失败，请下载查看';
  }
};

const renderPptxPreview = () => {
  if (!issuePreviewFileData.value) return;
  
  try {
    const base64Data = issuePreviewFileData.value.file_data.split(',')[1];
    const binaryString = atob(base64Data);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    pptxArrayBuffer.value = bytes.buffer;
  } catch (error) {
    ElMessage.error('PPT文件预览失败');
    pptxArrayBuffer.value = null;
  }
};

const handlePptxRendered = () => {
  console.log('PPT文件渲染完成');
};

const handlePptxError = (error) => {
  console.error('PPT文件渲染失败:', error);
  ElMessage.error('PPT文件预览失败，请下载查看');
};

const openIssuePdfInNewTab = () => {
  if (!issuePreviewFileData.value) return;
  const newWindow = window.open('', '_blank');
  if (newWindow) {
    newWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${issuePreviewFileData.value.file_name}</title>
          <style>
            body, html { margin: 0; padding: 0; height: 100%; overflow: hidden; }
            iframe { width: 100%; height: 100%; border: none; }
          </style>
        </head>
        <body>
          <iframe src="${issuePreviewFileData.value.file_data}"></iframe>
        </body>
      </html>
    `);
    newWindow.document.close();
  }
};

const openIssuePptInNewTab = () => {
  if (!issuePreviewFileData.value) return;
  window.open(issuePreviewFileData.value.file_data, '_blank');
};

const handleSizeChange = (val) => {
  pageSize.value = val;
  currentPage.value = 1;
  loadIssues();
};

const handleCurrentChange = (val) => {
  currentPage.value = val;
  loadIssues();
};

const showAddIssueDialog = () => {
  isEditIssue.value = false;
  issueForm.value = {
    id: null,
    project_id: null,
    description: '',
    proposer: '',
    propose_date: '',
    priority: 'medium',
    is_development_process: false,
    solution: '',
    verifier: ''
  };
  issueUploadAttachments.value = [];
  currentIssueAttachments.value = [];
  issueDialogVisible.value = true;
};

const showEditIssueDialog = async (issue) => {
  isEditIssue.value = true;
  
  let proposeDate = issue.propose_date;
  if (proposeDate) {
    if (typeof proposeDate === 'string' && proposeDate.includes('T')) {
      proposeDate = proposeDate.split('T')[0];
    }
  }
  
  issueForm.value = {
    id: issue.id,
    project_id: issue.project_id,
    description: issue.description,
    proposer: issue.proposer,
    propose_date: proposeDate,
    priority: issue.priority,
    is_development_process: !!issue.is_development_process,
    is_resolved: !!issue.is_resolved,
    solution: issue.solution,
    verifier: issue.verifier
  };
  
  const existingAttachments = issue.attachments || [];
  issueUploadAttachments.value = existingAttachments.map(attachment => ({
    name: attachment.file_name,
    uid: attachment.id,
    status: 'success',
    url: attachment.file_data
  }));
  
  issueDialogVisible.value = true;
};

const handleSaveIssue = async () => {
  if (!issueForm.value.project_id) {
    ElMessage.warning('请选择项目');
    return;
  }
  
  try {
    let issueId;
    
    if (isEditIssue.value) {
      const retainedAttachmentIds = issueUploadAttachments.value
        .filter(file => file.status === 'success' && file.uid)
        .map(file => parseInt(file.uid));
      
      issueForm.value.retained_attachment_ids = retainedAttachmentIds;
      
      await projectIssuesApi.updateProjectIssue(issueForm.value.id, issueForm.value);
      issueId = issueForm.value.id;
      ElMessage.success('编辑问题成功');
    } else {
      const result = await projectIssuesApi.createProjectIssue(issueForm.value);
      issueId = result.id;
      ElMessage.success('添加问题成功');
    }
    
    for (const file of issueUploadAttachments.value) {
      if (file.raw) {
        const formData = new FormData();
        formData.append('file', file.raw);
        formData.append('record_id', issueId);
        formData.append('record_type', 'issue');
        await attachmentsApi.uploadAttachment(formData);
      }
    }
    
    issueDialogVisible.value = false;
    loadIssues();
  } catch (error) {
    ElMessage.error(error?.response?.data?.error || '保存问题失败');
  }
};

const handleDeleteIssue = async (issue) => {
  try {
    await ElMessageBox.confirm('确定要删除这个问题吗？', '确认删除', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });
    
    await projectIssuesApi.deleteProjectIssue(issue.id);
    ElMessage.success('删除成功');
    loadIssues();
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败');
    }
  }
};

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getPriorityType = (priority) => {
  const priorityMap = {
    low: 'info',
    medium: 'warning',
    high: 'danger'
  };
  return priorityMap[priority] || '';
};

const getPriorityName = (priority) => {
  const priorityMap = {
    low: '低',
    medium: '中',
    high: '高'
  };
  return priorityMap[priority] || priority;
};

onMounted(() => {
  loadProjects();
  loadIssues();
});
</script>

<style scoped>
.issues-view {
  padding: 20px;
  height: calc(100vh - 80px);
  box-sizing: border-box;
  overflow: hidden;
}

.issues-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.issues-card :deep(.el-card__body) {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 0;
}

.card-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.table-wrapper {
  flex: 1;
  overflow: auto;
  padding: 20px 20px 0;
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

.button-container {
  display: flex;
  gap: 10px;
}

.status-circle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
}

.circle-empty {
  width: 16px;
  height: 16px;
  border: 2px solid #909399;
  border-radius: 50%;
}

.import-preview-container {
  width: 100%;
  max-width: 800px;
  overflow-x: auto;
  border: 1px solid #ebeef5;
  border-radius: 4px;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin: 20px 20px 10px;
  width: calc(100% - 40px);
  overflow-x: auto;
  padding-bottom: 10px;
  flex-shrink: 0;
}

/* 响应式调整 */
@media (max-width: 1200px) {
  .pagination-container {
    justify-content: center;
  }
}

@media (max-width: 768px) {
  .pagination-container {
    font-size: 12px;
  }
  
  .pagination-container :deep(.el-pagination__sizes) {
    display: none;
  }
  
  .pagination-container :deep(.el-pagination__total) {
    display: none;
  }
}

/* 响应式适配 */
@media (max-width: 1680px) {
  .issues-view {
    padding: 15px;
  }
}

@media (max-width: 1440px) {
  .issues-view {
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
  .issues-view {
    padding: 10px;
  }
  
  :deep(.el-pagination) {
    font-size: 12px;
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
  .issues-view {
    padding: 8px;
  }
  
  :deep(.el-dialog) {
    width: 450px !important;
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
}

@media (max-width: 1024px) {
  .issues-view {
    padding: 6px;
  }
  
  :deep(.el-dialog) {
    width: 400px !important;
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
}

.attachment-upload-container {
  max-height: 100px;
  overflow-y: auto;
}

.existing-attachments {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 150px;
  overflow-y: auto;
}

.existing-attachment {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  background-color: #f5f7fa;
  border-radius: 4px;
}

.existing-attachment span {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.preview-content {
  max-height: 70vh;
  overflow: auto;
}

.preview-image {
  display: flex;
  justify-content: center;
  align-items: center;
}

.preview-image img {
  max-width: 100%;
  max-height: 60vh;
  object-fit: contain;
}

.issue-attachments {
  display: flex;
  align-items: center;
  gap: 4px;
  color: #409EFF;
}

.attachment-count {
  color: #f56c6c;
  font-size: 12px;
  margin-left: 4px;
}

.issue-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.attachment-button-container {
  min-width: 100px;
  display: flex;
  align-items: center;
  gap: 4px;
}

.issue-attachments-list {
  max-height: 400px;
  overflow-y: auto;
}

.issue-attachment-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  margin-bottom: 8px;
  background-color: #f5f7fa;
  border-radius: 4px;
}

.attachment-info {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
}

.attachment-actions {
  display: flex;
  gap: 8px;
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
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #f7f8fa;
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

@media (max-width: 1680px) {
  .issues-view {
    padding: 15px;
  }
  
  .pagination-container {
    margin-top: 15px;
  }
}

@media (max-width: 1440px) {
  .issues-view {
    padding: 12px;
  }
  
  .pagination-container {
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
  
  :deep(.el-dialog) {
    width: 600px !important;
  }
  
  :deep(.el-table__header-wrapper th) {
    font-size: 13px;
  }
  
  :deep(.el-table__row td) {
    font-size: 12px;
  }
}

@media (max-width: 1366px) {
  .issues-view {
    padding: 10px;
  }
  
  .pagination-container {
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
  
  :deep(.el-dialog) {
    width: 550px !important;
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
  
  .preview-content {
    max-height: 60vh;
  }
  
  .pdf-container, .ppt-container, .excel-viewer-container, .docx-container, .markdown-container, .text-container {
    height: 50vh;
  }
}

@media (max-width: 1280px) {
  .issues-view {
    padding: 8px;
  }
  
  .pagination-container {
    margin-top: 8px;
  }
  
  :deep(.el-input) {
    width: 140px !important;
  }
  
  :deep(.el-select) {
    width: 110px !important;
  }
  
  :deep(.el-dialog) {
    width: 500px !important;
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
  
  .issue-actions {
    gap: 8px;
  }
  
  .attachment-button-container {
    min-width: 80px;
  }
}

@media (max-width: 1024px) {
  .issues-view {
    padding: 6px;
  }
  
  .pagination-container {
    margin-top: 6px;
  }
  
  :deep(.el-input) {
    width: 120px !important;
  }
  
  :deep(.el-select) {
    width: 100px !important;
  }
  
  :deep(.el-dialog) {
    width: 450px !important;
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
  
  .issue-actions {
    gap: 6px;
  }
  
  .attachment-button-container {
    min-width: 70px;
  }
  
  .attachment-count {
    font-size: 10px;
  }
}
</style>
