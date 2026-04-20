<template>
  <div class="project-detail-view" v-loading="pageLoading" element-loading-text="删除中...">
    <el-page-header @back="goBack" :content="project.name" class="page-header">
      <template #extra>
        <el-tag :type="getStatusType(project.status)">{{ project.status }}</el-tag>
      </template>
    </el-page-header>

    <el-card class="workflow-card">
      <template #header>
        <span style="font-weight: bold;">项目流程进度</span>
      </template>
      <el-steps :active="currentStepIndex" finish-status="success" simple>
        <el-step
          v-for="(step, index) in workflowSteps"
          :key="index"
          :title="step"
          @click.native="handleStepClick(index)"
          style="cursor: pointer;"
        />
      </el-steps>
      <div class="workflow-buttons">
        <el-button type="primary" @click="handlePrevStep" :disabled="currentStepIndex === 0">
          上一步
        </el-button>
        <el-button type="success" @click="handleNextStep" :disabled="currentStepIndex >= workflowSteps.length - 1">
          下一步
        </el-button>
      </div>
    </el-card>

    <el-tabs v-model="activeTab" class="main-tabs">
      <el-tab-pane label="基本信息" name="info">
        <el-card class="tab-card">
          <el-descriptions :column="2" border>
            <el-descriptions-item label="项目ID">{{ project.id }}</el-descriptions-item>
            <el-descriptions-item label="项目状态">
              <el-tag :type="getStatusType(project.status)">{{ project.status }}</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="创建时间">{{ formatDate(project.created_at) }}</el-descriptions-item>
            <el-descriptions-item label="更新时间">{{ formatDate(project.updated_at) }}</el-descriptions-item>
            <el-descriptions-item label="项目描述" :span="2">{{ project.description }}</el-descriptions-item>
            <el-descriptions-item label="项目负责人">{{ project.owner_username || '—' }}</el-descriptions-item>
            <el-descriptions-item label="我的角色">
              <el-tag v-if="project.is_owner" type="warning" size="small">负责人</el-tag>
              <el-tag v-else-if="project.is_collaborator" type="success" size="small">协作者</el-tag>
              <span v-else>—</span>
            </el-descriptions-item>
          </el-descriptions>

          <div style="margin-top: 20px;">
            <el-button type="primary" @click="handleEditProject">编辑项目信息</el-button>
          </div>
        </el-card>
      </el-tab-pane>

      <el-tab-pane v-if="project.is_owner" label="共享与协作者" name="collaborators">
        <el-card class="tab-card collab-card" shadow="never">
          <p class="collab-hint">
            仅项目负责人可管理协作者。添加后，双方会看到同一项目下的数据（待办、问题、时间线等）。
          </p>
          <div class="collab-invite">
            <el-select
              v-model="inviteSystemUserId"
              clearable
              filterable
              placeholder="从系统人员选择"
              no-data-text="暂无可选系统人员"
              style="width: 240px"
            >
              <el-option
                v-for="u in availableInviteUsers"
                :key="u.id"
                :label="u.username"
                :value="u.id"
              />
            </el-select>
            <el-button
              type="primary"
              :loading="inviteLoading"
              :disabled="!inviteSystemUserId"
              @click="handleAddCollaborator"
            >
              添加协作者
            </el-button>
          </div>
          <el-table
            :data="collaboratorsTableRows"
            row-key="id"
            size="small"
            empty-text="暂无协作者"
            style="margin-top: 12px"
          >
            <el-table-column label="用户名" min-width="160">
              <template #default="{ row }">
                <span>{{ row.username }}</span>
                <el-tag v-if="row._isOwner" size="small" type="warning" style="margin-left: 8px;">负责人</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="100" fixed="right">
              <template #default="{ row }">
                <el-button
                  v-if="!row._isOwner"
                  link
                  type="danger"
                  size="small"
                  @click="handleRemoveCollaborator(row)"
                >
                  移除
                </el-button>
                <span v-else class="collab-op-placeholder">—</span>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="项目成员" name="members">
        <el-card class="tab-card">
          <template #header>
            <div class="card-header">
              <span>成员列表</span>
              <div style="display: flex; gap: 10px;">
                <el-button v-if="selectedMembers.length > 0" type="danger" size="small" @click="handleBatchRemoveMembers">
                  <el-icon><Delete /></el-icon>
                  批量移除
                </el-button>
                <el-button type="primary" size="small" @click="handleAddMember">
                  <el-icon><Plus /></el-icon>
                  添加成员
                </el-button>
              </div>
            </div>
          </template>
          <div class="table-wrapper">
            <el-table :data="projectMembersWithLocalId" style="width: 100%" height="100%" @selection-change="handleMembersSelectionChange">
              <el-table-column type="selection" width="55" />
              <el-table-column label="ID" width="80">
                <template #default="{ row }">
                  {{ row.localId }}
                </template>
              </el-table-column>
              <el-table-column prop="name" label="姓名" />
              <el-table-column prop="email" label="邮箱" />
              <el-table-column prop="phone" label="电话" />
              <el-table-column prop="department" label="部门" />
              <el-table-column label="操作" width="100" fixed="right">
                <template #default="{ row }">
                  <el-button link type="danger" @click="handleRemoveMember(row)">移除</el-button>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="项目数据" name="data">
        <el-card class="tab-card">
          <template #header>
            <div class="card-header">
              <span>数据管理</span>
              <div style="display: flex; gap: 10px;">
                <el-button v-if="selectedData.length > 0" type="danger" size="small" @click="handleBatchDeleteData">
                  <el-icon><Delete /></el-icon>
                  批量删除
                </el-button>
                <el-button type="primary" size="small" @click="handleAddData">
                  <el-icon><Plus /></el-icon>
                  添加数据
                </el-button>
              </div>
            </div>
          </template>
          <div class="table-wrapper">
            <el-table :data="projectDataListWithLocalId" style="width: 100%" height="100%" @selection-change="handleDataSelectionChange">
              <el-table-column type="selection" width="55" />
              <el-table-column label="ID" width="80">
                <template #default="{ row }">
                  {{ row.localId }}
                </template>
              </el-table-column>
              <el-table-column prop="data_type" label="类型" width="120">
                <template #default="{ row }">
                  <el-tag>{{ row.data_type }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="content" label="内容" show-overflow-tooltip />
              <el-table-column label="创建时间" width="180">
                <template #default="{ row }">
                  {{ formatDate(row.created_at) }}
                </template>
              </el-table-column>
              <el-table-column label="操作" width="150" fixed="right">
                <template #default="{ row }">
                  <el-button link type="primary" @click="handleEditData(row)">编辑</el-button>
                  <el-button link type="danger" @click="handleDeleteData(row)">删除</el-button>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="项目文件" name="files">
        <el-card class="tab-card files-card">
          <template #header>
            <div class="card-header">
              <span>文件列表</span>
              <div style="display: flex; gap: 10px;">
                <el-button v-if="selectedFiles.length > 0" type="danger" size="small" @click="handleBatchDeleteFiles">
                  <el-icon><Delete /></el-icon>
                  批量删除
                </el-button>
                <el-upload
                  :auto-upload="false"
                  :show-file-list="false"
                  :on-change="handleFileChange"
                >
                  <el-button type="primary" size="small">
                    <el-icon><Upload /></el-icon>
                    上传文件
                  </el-button>
                </el-upload>
              </div>
            </div>
          </template>
          <div class="table-wrapper">
            <el-table :data="projectFilesWithLocalId" style="width: 100%" height="100%" @selection-change="handleFilesSelectionChange">
              <el-table-column type="selection" width="55" />
              <el-table-column label="ID" width="80">
                <template #default="{ row }">
                  {{ row.localId }}
                </template>
              </el-table-column>
              <el-table-column label="流程进度" width="120">
                <template #default="{ row }">
                  <el-tag :type="getStatusType(row.data_type)">{{ row.data_type || '未分类' }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="file_name" label="文件名" />
              <el-table-column label="上传时间" width="120">
                <template #default="{ row }">
                  {{ formatDate(row.created_at) }}
                </template>
              </el-table-column>
              <el-table-column label="操作" width="200" fixed="right">
                <template #default="{ row }">
                  <el-button link type="primary" @click="handlePreviewFile(row)">预览</el-button>
                  <el-button link type="primary" @click="handleDownloadFile(row)">下载</el-button>
                  <el-button link type="danger" @click="handleDeleteFile(row)">删除</el-button>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="项目计划" name="plan">
        <el-card class="tab-card">
          <template #header>
            <div class="card-header">
              <span>项目计划管理</span>
              <div style="display: flex; gap: 10px;">
                <el-button v-if="selectedPlans.length > 0" type="danger" size="small" @click="handleBatchDeletePlans">
                  <el-icon><Delete /></el-icon>
                  批量删除
                </el-button>
                <el-button type="success" size="small" @click="handleExportPlanTemplate">
                  <el-icon><Download /></el-icon>
                  导出模板
                </el-button>
                <el-upload
                  :auto-upload="false"
                  :show-file-list="false"
                  :on-change="handlePlanTemplateUpload"
                  accept=".xlsx,.xls"
                >
                  <el-button type="info" size="small">
                    <el-icon><Upload /></el-icon>
                    上传数据
                  </el-button>
                </el-upload>
                <el-button type="warning" size="small" @click="handleExportProjectPlan">
                  <el-icon><Download /></el-icon>
                  导出数据
                </el-button>
                <el-button type="primary" size="small" @click="handleAddPlan">
                  <el-icon><Plus /></el-icon>
                  添加计划
                </el-button>
              </div>
            </div>
          </template>
          <div class="table-wrapper">
            <el-table :data="projectPlanListWithLocalId" style="width: 100%" height="100%" @selection-change="handlePlansSelectionChange">
              <el-table-column type="selection" width="55" />
              <el-table-column label="序号" width="80">
                <template #default="{ row }">
                  {{ row.localId }}
                </template>
              </el-table-column>
              <el-table-column prop="phase" label="阶段" width="150" />
              <el-table-column prop="task_name" label="任务名称" width="200" />
              <el-table-column prop="task_content" label="任务内容" show-overflow-tooltip />
              <el-table-column prop="estimated_hours" label="预估工时" width="100" />
              <el-table-column label="开始时间" width="120">
                <template #default="{ row }">
                  {{ formatDate(row.start_date) }}
                </template>
              </el-table-column>
              <el-table-column label="计划完成时间" width="120">
                <template #default="{ row }">
                  {{ formatDate(row.planned_end_date) }}
                </template>
              </el-table-column>
              <el-table-column prop="responsible_person" label="责任人" width="120" />
              <el-table-column prop="completion_status" label="完成情况" width="120">
                <template #default="{ row }">
                  <el-tag :type="row.completion_status === '已完成' ? 'success' : row.completion_status === '进行中' ? 'warning' : ''">
                    {{ row.completion_status }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="milestone" label="里程碑" width="100">
                <template #default="{ row }">
                  <el-tag :type="row.milestone === '是' ? 'danger' : ''">
                    {{ row.milestone || '否' }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="remarks" label="备注" show-overflow-tooltip />
              <el-table-column label="操作" width="150" fixed="right">
                <template #default="{ row }">
                  <el-button link type="primary" @click="handleEditPlan(row)">编辑</el-button>
                  <el-button link type="danger" @click="handleDeletePlan(row)">删除</el-button>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </el-card>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="memberDialogVisible" title="添加成员" width="400px" :close-on-click-modal="false">
      <el-select v-model="selectedMemberId" placeholder="请选择成员" style="width: 100%;">
        <el-option
          v-for="member in availableMembers"
          :key="member.id"
          :label="member.name"
          :value="member.id"
        />
      </el-select>
      <template #footer>
        <el-button @click="memberDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitMember">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="dataDialogVisible" :title="dataDialogTitle" width="500px" :close-on-click-modal="false">
      <el-form :model="dataForm" label-width="80px">
        <el-form-item label="类型">
          <el-select v-model="dataForm.data_type" placeholder="请选择类型">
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
        <el-form-item label="内容">
          <el-input v-model="dataForm.content" type="textarea" :rows="5" placeholder="请输入内容" />
        </el-form-item>
        <el-form-item label="上传文件">
          <el-upload
            v-model:file-list="uploadFiles"
            multiple
            :auto-upload="false"
            accept=".doc,.docx,.xls,.xlsx,.pdf,.jpg,.jpeg,.png,.gif"
            :on-change="handleUploadFileChange"
            :show-file-list="false"
          >
            <el-button type="primary">
              <el-icon><Upload /></el-icon>
              选择文件
            </el-button>
            <template #tip>
              <div class="el-upload__tip">
                支持上传多个文件，格式包括：Word、Excel、PDF、图片等
              </div>
            </template>
          </el-upload>
        </el-form-item>
        <el-form-item label="已选文件">
          <div class="selected-files-container">
            <div v-if="uploadFiles.length === 0" style="color: #909399; text-align: center; padding: 20px;">
              暂无已选文件
            </div>
            <div v-else>
              <div 
                v-for="(file, index) in uploadFiles" 
                :key="index"
                style="display: flex; justify-content: space-between; align-items: center; padding: 8px; margin-bottom: 8px; border: 1px solid #e5e7eb; border-radius: 4px;"
              >
                <span style="display: flex; align-items: center; gap: 8px;">
                  <el-icon><Document /></el-icon>
                  <span style="font-size: 14px; color: #303133;">{{ file.name }}</span>
                </span>
                <el-button link type="danger" size="small" @click="handleRemoveFile(index)">
                  删除
                </el-button>
              </div>
            </div>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dataDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitData">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="editProjectDialogVisible" title="编辑项目" width="500px" :close-on-click-modal="false">
      <el-form :model="editProjectForm" label-width="80px">
        <el-form-item label="项目名称">
          <el-input v-model="editProjectForm.name" placeholder="请输入项目名称" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="editProjectForm.description" type="textarea" :rows="3" placeholder="请输入项目描述" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="editProjectForm.status" placeholder="请选择状态">
            <el-option
              v-for="step in workflowSteps"
              :key="step"
              :label="step"
              :value="step"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editProjectDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitEditProject">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="planDialogVisible" :title="planDialogTitle" width="700px" :close-on-click-modal="false">
      <el-form :model="planForm" label-width="120px">
        <el-form-item label="阶段">
          <el-select v-model="planForm.phase" placeholder="请选择阶段">
            <el-option label="项目确定阶段" value="项目确定阶段" />
            <el-option label="需求调研阶段" value="需求调研阶段" />
            <el-option label="数据整理阶段" value="数据整理阶段" />
            <el-option label="系统实现阶段" value="系统实现阶段" />
            <el-option label="用户测试阶段" value="用户测试阶段" />
            <el-option label="系统上线阶段" value="系统上线阶段" />
            <el-option label="项目验收阶段" value="项目验收阶段" />
            <el-option label="项目总结阶段" value="项目总结阶段" />
          </el-select>
        </el-form-item>
        <el-form-item label="任务名称">
          <el-input v-model="planForm.task_name" placeholder="请输入任务名称" />
        </el-form-item>
        <el-form-item label="任务内容">
          <el-input v-model="planForm.task_content" type="textarea" :rows="3" placeholder="请输入任务内容" />
        </el-form-item>
        <el-form-item label="预估工时">
          <el-input v-model="planForm.estimated_hours" placeholder="请输入预估工时" type="number" step="0.5" />
        </el-form-item>
        <el-form-item label="开始时间">
          <el-date-picker v-model="planForm.start_date" type="date" placeholder="选择开始时间" style="width: 100%" />
        </el-form-item>
        <el-form-item label="计划完成时间">
          <el-date-picker v-model="planForm.planned_end_date" type="date" placeholder="选择计划完成时间" style="width: 100%" />
        </el-form-item>
        <el-form-item label="责任人">
          <el-input v-model="planForm.responsible_person" placeholder="请输入责任人" />
        </el-form-item>
        <el-form-item label="完成情况">
          <el-select v-model="planForm.completion_status" placeholder="请选择完成情况">
            <el-option label="未开始" value="未开始" />
            <el-option label="进行中" value="进行中" />
            <el-option label="已完成" value="已完成" />
          </el-select>
        </el-form-item>
        <el-form-item label="里程碑任务">
          <el-select v-model="planForm.milestone" placeholder="请选择">
            <el-option label="否" value="否" />
            <el-option label="是" value="是" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="planForm.remarks" type="textarea" :rows="2" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="planDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitPlan">确定</el-button>
      </template>
    </el-dialog>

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
import { ref, onMounted, computed, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import * as XLSX from 'xlsx'
import ExcelJS from 'exceljs'
import { renderAsync } from 'docx-preview'
import MarkdownIt from 'markdown-it'
import VueOfficePptx from '@vue-office/pptx'
import { authApi, projectsApi, membersApi, projectDataApi, projectFilesApi, projectPlanApi } from '@/api'

const route = useRoute()
const router = useRouter()
const projectId = computed(() => route.params.id)

const workflowSteps = [
  '项目确定',
  '需求实现',
  '数据整理',
  '系统实现',
  '用户测试',
  '系统上线',
  '项目验收',
  '项目总结'
]

const project = ref({})
const collaboratorsPayload = ref({ owner: null, collaborators: [] })
const inviteSystemUserId = ref(null)
const inviteLoading = ref(false)
const systemUsers = ref([])
const projectMembers = ref([])
const projectDataList = ref([])
const projectFiles = ref([])
const projectPlanList = ref([])
const allMembers = ref([])
const activeTab = ref('info')

const selectedMembers = ref([])
const selectedData = ref([])
const selectedFiles = ref([])
const selectedPlans = ref([])

// Loading状态
const batchMembersLoading = ref(false)
const batchDataLoading = ref(false)
const batchFilesLoading = ref(false)
const batchPlansLoading = ref(false)
const pageLoading = ref(false)

const memberDialogVisible = ref(false)
const selectedMemberId = ref(null)

const dataDialogVisible = ref(false)
const dataDialogTitle = ref('')
const isEditData = ref(false)
const dataForm = ref({
  id: null,
  data_type: '',
  content: ''
})
const uploadFiles = ref([])

const planDialogVisible = ref(false)
const planDialogTitle = ref('')
const isEditPlan = ref(false)
const planForm = ref({
  id: null,
  phase: '',
  task_name: '',
  task_content: '',
  estimated_hours: '',
  start_date: '',
  planned_end_date: '',
  responsible_person: '',
  completion_status: '未开始',
  milestone: '否',
  remarks: ''
})

const editProjectDialogVisible = ref(false)
const editProjectForm = ref({
  name: '',
  description: '',
  status: ''
})

const previewDialogVisible = ref(false)
const previewFileData = ref(null)
const excelSheetName = ref('Sheet1')
const renderedMarkdown = ref('')
const textContent = ref('')
const pptxArrayBuffer = ref(null)

const currentStepIndex = computed(() => {
  return workflowSteps.indexOf(project.value.status)
})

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

const availableMembers = computed(() => {
  const assignedIds = projectMembers.value.map(m => m.id)
  return allMembers.value.filter(m => !assignedIds.includes(m.id))
})

const projectMembersWithLocalId = computed(() => {
  return projectMembers.value.map((item, index) => ({
    ...item,
    localId: index + 1
  }))
})

const projectDataListWithLocalId = computed(() => {
  return projectDataList.value.map((item, index) => ({
    ...item,
    localId: index + 1
  }))
})

const projectFilesWithLocalId = computed(() => {
  return projectFiles.value.map((item, index) => ({
    ...item,
    localId: index + 1
  }))
})

const projectPlanListWithLocalId = computed(() => {
  return projectPlanList.value.map((item, index) => ({
    ...item,
    localId: index + 1
  }))
})

const formatDate = (dateStr) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const goBack = () => {
  router.push('/projects')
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
    '项目总结': 'success'
  }
  return types[status] || ''
}

const getStepIcon = (index) => {
  const icons = [
    'Flag',
    'EditPen',
    'DataAnalysis',
    'Connection',
    'Operation',
    'Upload',
    'Check',
    'Document'
  ]
  return icons[index] || 'Document'
}

const collaboratorsList = computed(() => {
  const raw = collaboratorsPayload.value?.collaborators
  return Array.isArray(raw) ? raw : []
})

const availableInviteUsers = computed(() => {
  const collaboratorIds = new Set(collaboratorsList.value.map((item) => String(item.id)))
  const ownerId = Number(collaboratorsPayload.value?.owner?.id)
  return systemUsers.value.filter((user) => {
    const uid = Number(user.id)
    if (uid === ownerId) return false
    return !collaboratorIds.has(String(user.id))
  })
})

/** 负责人置顶一行 + 全部协作者，便于协作者也能看到完整名单 */
const collaboratorsTableRows = computed(() => {
  const owner = collaboratorsPayload.value?.owner
  const list = collaboratorsList.value
  const rows = []
  if (owner != null && owner.id != null) {
    rows.push({ ...owner, _isOwner: true })
  }
  for (const c of list) {
    rows.push({ ...c, _isOwner: false })
  }
  return rows
})

const loadProject = async () => {
  try {
    project.value = await projectsApi.getProject(projectId.value)
  } catch (error) {
    ElMessage.error('加载项目信息失败')
  }
}

const loadCollaborators = async () => {
  const pid = projectId.value
  if (pid === undefined || pid === null || String(pid).trim() === '') return
  try {
    const data = await projectsApi.getCollaborators(pid)
    collaboratorsPayload.value = {
      owner: data?.owner ?? null,
      collaborators: Array.isArray(data?.collaborators) ? data.collaborators : []
    }
  } catch (e) {
    console.error('加载协作者失败', e)
    collaboratorsPayload.value = { owner: null, collaborators: [] }
  }
}

const loadSystemUsers = async () => {
  try {
    const rows = await authApi.getUsers()
    systemUsers.value = Array.isArray(rows) ? rows : []
  } catch (e) {
    console.error('加载系统人员失败', e)
    systemUsers.value = []
  }
}

const handleAddCollaborator = async () => {
  if (!inviteSystemUserId.value) {
    ElMessage.warning('请先从系统人员中选择用户')
    return
  }
  const selected = availableInviteUsers.value.find(
    (item) => Number(item.id) === Number(inviteSystemUserId.value)
  )
  if (!selected) {
    ElMessage.warning('未找到可添加的系统人员，请刷新后重试')
    return
  }

  inviteLoading.value = true
  try {
    await projectsApi.addCollaborator(projectId.value, { username: selected.username })
    ElMessage.success('已添加协作者')
    inviteSystemUserId.value = null
    await loadCollaborators()
  } catch {
    /* 错误已由 request 拦截器提示 */
  } finally {
    inviteLoading.value = false
  }
}

const handleRemoveCollaborator = async (row) => {
  if (row._isOwner) return
  try {
    await ElMessageBox.confirm(`确定移除协作者「${row.username}」吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await projectsApi.removeCollaborator(projectId.value, Number(row.id))
    ElMessage.success('已移除')
    await loadCollaborators()
  } catch (e) {
    if (e !== 'cancel') {
      /* 错误已由 request 拦截器提示 */
    }
  }
}

const loadProjectMembers = async () => {
  try {
    projectMembers.value = await projectsApi.getProjectMembers(projectId.value)
  } catch (error) {
    ElMessage.error('加载项目成员失败')
  }
}

const loadAllMembers = async () => {
  try {
    allMembers.value = await membersApi.getMembers()
  } catch (error) {
    ElMessage.error('加载成员列表失败')
  }
}

const loadProjectData = async () => {
  try {
    projectDataList.value = await projectDataApi.getProjectData(projectId.value)
  } catch (error) {
    ElMessage.error('加载项目数据失败')
  }
}

const loadProjectFiles = async () => {
  try {
    projectFiles.value = await projectFilesApi.getProjectFiles(projectId.value)
  } catch (error) {
    ElMessage.error('加载项目文件失败')
  }
}

const loadProjectPlan = async () => {
  try {
    projectPlanList.value = await projectPlanApi.getProjectPlan(projectId.value)
  } catch (error) {
    ElMessage.error('加载项目计划失败')
  }
}

const handleStepClick = async (index) => {
  try {
    await ElMessageBox.confirm(`确定要将项目状态更改为"${workflowSteps[index]}"吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await projectsApi.updateProject(projectId.value, {
      ...project.value,
      status: workflowSteps[index]
    })
    project.value.status = workflowSteps[index]
    ElMessage.success('状态更新成功')
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('状态更新失败')
    }
  }
}

const handlePrevStep = async () => {
  if (currentStepIndex.value > 0) {
    await handleStepClick(currentStepIndex.value - 1)
  }
}

const handleNextStep = async () => {
  if (currentStepIndex.value < workflowSteps.length - 1) {
    await handleStepClick(currentStepIndex.value + 1)
  }
}

const handleEditProject = () => {
  editProjectForm.value = {
    name: project.value.name,
    description: project.value.description,
    status: project.value.status
  }
  editProjectDialogVisible.value = true
}

const handleSubmitEditProject = async () => {
  if (!editProjectForm.value.name) {
    ElMessage.warning('请输入项目名称')
    return
  }
  try {
    await projectsApi.updateProject(projectId.value, editProjectForm.value)
    project.value = { ...project.value, ...editProjectForm.value }
    ElMessage.success('更新成功')
    editProjectDialogVisible.value = false
  } catch (error) {
    ElMessage.error('更新失败')
  }
}

const handleAddMember = () => {
  memberDialogVisible.value = true
}

const handleSubmitMember = async () => {
  if (!selectedMemberId.value) {
    ElMessage.warning('请选择成员')
    return
  }
  try {
    await projectsApi.addProjectMember(projectId.value, { member_id: selectedMemberId.value })
    ElMessage.success('添加成功')
    memberDialogVisible.value = false
    selectedMemberId.value = null
    loadProjectMembers()
  } catch (error) {
    ElMessage.error('添加失败')
  }
}

const handleRemoveMember = async (row) => {
  try {
    await ElMessageBox.confirm('确定要移除该成员吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await projectsApi.removeProjectMember(projectId.value, row.id)
    ElMessage.success('移除成功')
    loadProjectMembers()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('移除失败')
    }
  }
}

const handleMembersSelectionChange = (val) => {
  selectedMembers.value = val
}

const handleBatchRemoveMembers = async () => {
  if (selectedMembers.value.length === 0) return
  
  try {
    await ElMessageBox.confirm(`确定要移除选中的 ${selectedMembers.value.length} 个成员吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    pageLoading.value = true
    
    for (const member of selectedMembers.value) {
      await projectsApi.removeProjectMember(projectId.value, member.id)
    }
    
    ElMessage.success(`成功移除 ${selectedMembers.value.length} 个成员`)
    selectedMembers.value = []
    loadProjectMembers()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('批量移除失败')
    }
  } finally {
    pageLoading.value = false
  }
}

const handleAddData = () => {
  isEditData.value = false
  dataDialogTitle.value = '添加数据'
  dataForm.value = { id: null, data_type: project.value.status || '项目确定', content: '' }
  uploadFiles.value = []
  dataDialogVisible.value = true
}

const handleEditData = (row) => {
  isEditData.value = true
  dataDialogTitle.value = '编辑数据'
  dataForm.value = { ...row }
  uploadFiles.value = []
  dataDialogVisible.value = true
}

const handleUploadFileChange = (file, fileList) => {
  uploadFiles.value = fileList
}

const handleRemoveFile = (index) => {
  uploadFiles.value.splice(index, 1)
}

const handleSubmitData = async () => {
  if (!dataForm.value.data_type || !dataForm.value.content) {
    ElMessage.warning('请填写完整信息')
    return
  }
  try {
    if (isEditData.value) {
      await projectDataApi.updateProjectData(dataForm.value.id, { content: dataForm.value.content })
      ElMessage.success('更新成功')
    } else {
      await projectDataApi.createProjectData({
        project_id: projectId.value,
        data_type: dataForm.value.data_type,
        content: dataForm.value.content
      })
      ElMessage.success('创建成功')
    }

    // 上传文件
    if (uploadFiles.value.length > 0) {
      for (const file of uploadFiles.value) {
        const formData = new FormData()
        formData.append('file', file.raw)
        formData.append('project_id', projectId.value)
        formData.append('data_type', dataForm.value.data_type)
        
        await projectFilesApi.uploadProjectFile(formData)
      }
      ElMessage.success(`成功上传 ${uploadFiles.value.length} 个文件`)
    }

    dataDialogVisible.value = false
    loadProjectData()
    loadProjectFiles()
  } catch (error) {
    ElMessage.error(isEditData.value ? '更新失败' : '创建失败')
  }
}

const handleDeleteData = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除该数据吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await projectDataApi.deleteProjectData(row.id)
    ElMessage.success('删除成功')
    loadProjectData()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

const handleDataSelectionChange = (val) => {
  selectedData.value = val
}

const handleBatchDeleteData = async () => {
  if (selectedData.value.length === 0) return
  
  try {
    await ElMessageBox.confirm(`确定要删除选中的 ${selectedData.value.length} 条数据吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    pageLoading.value = true
    
    for (const data of selectedData.value) {
      await projectDataApi.deleteProjectData(data.id)
    }
    
    ElMessage.success(`成功删除 ${selectedData.value.length} 条数据`)
    selectedData.value = []
    loadProjectData()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('批量删除失败')
    }
  } finally {
    pageLoading.value = false
  }
}

const handleFileChange = async (file) => {
  try {
    const formData = new FormData()
    formData.append('file', file.raw)
    formData.append('project_id', projectId.value)
    formData.append('data_type', project.value.status || '项目确定')
    
    await projectFilesApi.uploadProjectFile(formData)
    ElMessage.success('上传成功')
    loadProjectFiles()
  } catch (error) {
    ElMessage.error('上传失败')
  }
}

const handlePreviewFile = async (row) => {
  try {
    previewFileData.value = await projectFilesApi.getProjectFile(row.id)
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
          <el-button type="primary" @click="handleDownloadFile(previewFileData)">
            <el-icon><Download /></el-icon>
            下载文件
          </el-button>
        </td>
      </tr>
    `
  }
}

const md = new MarkdownIt()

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
        <el-button type="primary" @click="handleDownloadFile(previewFileData)">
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
        <el-button type="primary" @click="handleDownloadFile(previewFileData)">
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

const handleDownloadFile = async (row) => {
  try {
    let fileData = row
    if (!fileData.file_data) {
      fileData = await projectFilesApi.getProjectFile(row.id)
    }
    
    const link = document.createElement('a')
    link.href = fileData.file_data
    link.download = fileData.file_name
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  } catch (error) {
    ElMessage.error('下载失败')
  }
}

const handleDeleteFile = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除该文件吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await projectFilesApi.deleteProjectFile(row.id)
    ElMessage.success('删除成功')
    loadProjectFiles()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

const handleFilesSelectionChange = (val) => {
  selectedFiles.value = val
}

const handleBatchDeleteFiles = async () => {
  if (selectedFiles.value.length === 0) return
  
  try {
    await ElMessageBox.confirm(`确定要删除选中的 ${selectedFiles.value.length} 个文件吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    pageLoading.value = true
    
    for (const file of selectedFiles.value) {
      await projectFilesApi.deleteProjectFile(file.id)
    }
    
    ElMessage.success(`成功删除 ${selectedFiles.value.length} 个文件`)
    selectedFiles.value = []
    loadProjectFiles()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('批量删除失败')
    }
  } finally {
    pageLoading.value = false
  }
}

const handleAddPlan = () => {
  isEditPlan.value = false
  planDialogTitle.value = '添加计划'
  planForm.value = {
    id: null,
    phase: '',
    task_name: '',
    task_content: '',
    estimated_hours: '',
    start_date: '',
    planned_end_date: '',
    responsible_person: '',
    completion_status: '未开始',
    milestone: '否',
    remarks: ''
  }
  planDialogVisible.value = true
}

const handleEditPlan = (row) => {
  isEditPlan.value = true
  planDialogTitle.value = '编辑计划'
  planForm.value = { ...row }
  planDialogVisible.value = true
}

const handleSubmitPlan = async () => {
  if (!planForm.value.phase || !planForm.value.task_name) {
    ElMessage.warning('请填写阶段和任务名称')
    return
  }
  
  const planData = { ...planForm.value }
  
  if (planData.start_date) {
    if (planData.start_date instanceof Date) {
      planData.start_date = planData.start_date.toISOString().split('T')[0]
    } else if (typeof planData.start_date === 'string' && planData.start_date.includes('T')) {
      planData.start_date = planData.start_date.split('T')[0]
    }
  }
  
  if (planData.planned_end_date) {
    if (planData.planned_end_date instanceof Date) {
      planData.planned_end_date = planData.planned_end_date.toISOString().split('T')[0]
    } else if (typeof planData.planned_end_date === 'string' && planData.planned_end_date.includes('T')) {
      planData.planned_end_date = planData.planned_end_date.split('T')[0]
    }
  }
  
  try {
    if (isEditPlan.value) {
      await projectPlanApi.updateProjectPlan(planForm.value.id, planData)
      ElMessage.success('更新成功')
    } else {
      await projectPlanApi.createProjectPlan({
        project_id: projectId.value,
        ...planData
      })
      ElMessage.success('创建成功')
    }
    planDialogVisible.value = false
    loadProjectPlan()
  } catch (error) {
    ElMessage.error(isEditPlan.value ? '更新失败' : '创建失败')
  }
}

const handleDeletePlan = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除该计划吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await projectPlanApi.deleteProjectPlan(row.id)
    ElMessage.success('删除成功')
    loadProjectPlan()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

const handlePlansSelectionChange = (val) => {
  selectedPlans.value = val
}

const handleBatchDeletePlans = async () => {
  if (selectedPlans.value.length === 0) return
  
  try {
    await ElMessageBox.confirm(`确定要删除选中的 ${selectedPlans.value.length} 条计划吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    pageLoading.value = true
    
    for (const plan of selectedPlans.value) {
      await projectPlanApi.deleteProjectPlan(plan.id)
    }
    
    ElMessage.success(`成功删除 ${selectedPlans.value.length} 条计划`)
    selectedPlans.value = []
    loadProjectPlan()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('批量删除失败')
    }
  } finally {
    pageLoading.value = false
  }
}

const handlePlanTemplateUpload = async (file) => {
  try {
    const reader = new FileReader()
    reader.onload = async (e) => {
      try {
        const data = new Uint8Array(e.target.result)
        const workbook = XLSX.read(data, { type: 'array' })
        const firstSheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[firstSheetName]
        
        // 使用数组格式解析Excel，保留所有数据
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 })
        
        if (jsonData.length< 3) {
          ElMessage.warning('模板文件中没有数据')
          return
        }
        
        // 跳过第一行表头和第二行的表头行，从第三行开始处理数据
        const plans = []
        let currentPhase = ''
        let orderIndex = 0
        
        for (let i = 2; i< jsonData.length; i++) {
            const row = jsonData[i]
            if (!row || row.length === 0) continue
            
            // 如果第一列有值，更新当前阶段
            if (row[0]) {
              currentPhase = row[0]
            }
            
            const taskName = row[2]
            if (!taskName || taskName === '任务名称') continue
            
            // 解析日期（支持Excel日期序列号和字符串格式）
            let startDate = null
            let endDate = null
            
            // 解析开始时间（索引5）
            if (row[5]) {
              if (typeof row[5] === 'number') {
                try {
                  startDate = new Date((row[5] - 25569) * 86400 * 1000).toISOString().split('T')[0]
                } catch (e) {
                  startDate = null
                }
              } else if (typeof row[5] === 'string') {
                const dateMatch = row[5].match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/)
                if (dateMatch) {
                  startDate = `${dateMatch[1]}-${String(dateMatch[2]).padStart(2, '0')}-${String(dateMatch[3]).padStart(2, '0')}`
                }
              }
            }
            
            // 解析完成时间（索引6）
            if (row[6]) {
              if (typeof row[6] === 'number') {
                try {
                  endDate = new Date((row[6] - 25569) * 86400 * 1000).toISOString().split('T')[0]
                } catch (e) {
                  endDate = null
                }
              } else if (typeof row[6] === 'string') {
                const dateMatch = row[6].match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/)
                if (dateMatch) {
                  endDate = `${dateMatch[1]}-${String(dateMatch[2]).padStart(2, '0')}-${String(dateMatch[3]).padStart(2, '0')}`
                }
              }
            }
            
            // 解析完成情况（索引8 - 任务完成百分比）
            let completionStatus = '未开始'
            if (row[8]) {
              if (typeof row[8] === 'number') {
                completionStatus = row[8] === 100 ? '已完成' : '进行中'
              } else if (typeof row[8] === 'string') {
                const percentMatch = row[8].match(/(\d+)%/)
                if (percentMatch) {
                  const percent = parseInt(percentMatch[1])
                  completionStatus = percent === 100 ? '已完成' : '进行中'
                }
              }
            }
            
            // 解析里程碑任务（索引7）
            let milestone = '否'
            if (row[7]) {
              milestone = String(row[7]).trim() === '是' ? '是' : '否'
            }
            
            plans.push({
              phase: currentPhase || '',
              task_name: taskName || '',
              task_content: row[3] || '',
              estimated_hours: row[4] ? parseFloat(row[4]) || null : null,
              start_date: startDate,
              planned_end_date: endDate,
              responsible_person: row[9] || '',
              completion_status: completionStatus,
              milestone: milestone,
              remarks: row[10] || '',
              order_index: orderIndex++
            })
          }
        
        if (plans.length === 0) {
          ElMessage.warning('模板文件中没有有效数据')
          return
        }
        
        await projectPlanApi.batchUpdateProjectPlan({
          project_id: projectId.value,
          plans
        })
        
        ElMessage.success(`成功导入 ${plans.length} 条计划数据`)
        loadProjectPlan()
      } catch (error) {

        ElMessage.error('导入模板失败，请检查文件格式')
      }
    }
    reader.readAsArrayBuffer(file.raw)
  } catch (error) {
    ElMessage.error('读取文件失败')
  }
}

const handleExportPlanTemplate = () => {
  try {
    // 创建表头行
    const headers = [
      '项目阶段',
      '序号',
      '任务名称',
      '主要工作内容',
      '工期',
      '计划开始时间',
      '计划完成时间',
      '里程碑任务',
      '任务完成百分比',
      '任务主体',
      '备注'
    ]
    
    // 创建数据行（与Excel文件完全一致）
    const data = [
      ['项目确定阶段', 1, '项目接洽资料准备', '项目章程、项目通讯录等', '1个工作日', '', '', '否', '', '华天软件', ''],
      ['', 2, '编制计划、调研问卷', '初版项目计划、调研计划', '1个工作日', '', '', '否', '', '华天软件', ''],
      ['需求调研阶段', 1, '总体部门调研', '1.设计部调研。\n2.项目部调研。\n3.工艺部调研。\n4.其他部门调研。                                    5.ERP集成调研，思普PLM数据往华天PLM迁徙调 研。', '4个工作日', '', '', '否', '', '仁洁智能、华天软件', ''],
      ['', 2, '调研记录整理及分析汇报', '1.华天实施人员根据调研情况，将调研内容整理成调研记录。', '3个工作日', '', '', '否', '', '仁洁智能、华天软件', ''],
      ['', 3, '总体设计方案编写', '1.华天实施人员根据调研记录和技术协议，整体系统规划方案，详细描述未来使用系统进行日常工作的及数据管理的详细实现方式。', '7个工作日', '', '', '否', '', '华天软件', ''],
      ['', 4, '方案内部评审', '1.华天方内部业务专家对业务方案进行内部审核，评审可执行性及方案合理性。', '1个工作日', '', '', '否', '', '华天软件', ''],
      ['', 5, '方案汇报及方案确认', '1.华天实施人员对详细总体设计方案进行宣讲，接受用户评审，并按客户意见进行讨论修改，形成最终版并签字确认。', '2个工作日', '', '', '是', '', '仁洁智能、华天软件', ''],
      ['数据整理阶段', 1, '确定数据整理方案及计划并确认', '1.根据系统规划，华天方出具数据整理方案，详细描述需要整理支撑系统运行的基础数据，包括审批流程，图文档模板，物料分类及属性，标准件库及外购件库等。\n2.制定数据整理计划，落实数据整理责任人，及完成时间。', '2个工作日', '', '', '否', '', '华天软件', ''],
      ['', 2, '数据整理培训', '1.华天方对数据整理人员培训数据整理内容，方式及整理模板的使用，方便数据整理人员理解如何进行数据整理。', '0.5个工作日', '', '', '否', '', '仁洁智能、华天软件', ''],
      ['', 3, '客户数据整理（含思普数据导出），整理过程技术指导', '1.用户根据培训的方式，对方案中约定的数据整理范围，按计划进行数据整理。', '27个工作日', '', '', '否', '', '仁洁智能', ''],
      ['', 4, '收集客户整理数据（含思普数据清洗），进行完整性审核', '1.华天实施人员对整理数据进行检查，审核数据的整理情况是否符合数据整理方案中的规则约定。', '27个工作日', '', '', '否', '', '华天软件', ''],
      ['', 5, '整理数据与客户领导讨论确认', '1.甲方业务部门领导对整理的数据进行审核确认，是否满足管理相关要求。', '27个工作日', '', '', '否', '', '仁洁智能', ''],
      ['系统实现阶段', 1, '申请程序包，安装服务器及客户端程序，许可申请', '1、安装好初始系统后，签订安装报告', '2个工作日', '', '', '是', '', '华天软件', ''],
      ['', 2, '系统（业务）管理员培训', '华天实施人员准备测试指导手册。', '1个工作日', '', '', '否', '', '仁洁智能、华天软件', ''],
      ['', 3, '系统配置', '根据《总体设计方案》完成系统配置', '30个工作日', '', '', '否', '', '', ''],
      ['用户测试阶段', 1, '编制测试计划并与客户确认', '华天实施人员编制测试计划，甲方指定参与测试的关键用户。', '2个工作日', '', '', '否', '', '仁洁智能、华天软件', ''],
      ['', 2, '测试场景准备', '华天实施人员准备测试指导手册。', '3个工作日', '', '', '否', '', '仁洁智能、华天软件', ''],
      ['', 3, '关键用户培训及测试', '对系统的基本操作进行分批培训，并指导关键用户操作练习。', '10个工作日', '', '', '否', '', '仁洁智能、华天软件', ''],
      ['', 5, '功能确认及测试报告确认', '测试完成并解决掉系统问题后，需要签订功能确认单及测试报告。', '1个工作日', '', '', '否', '', '仁洁智能、华天软件', ''],
      ['上线运行阶段', 1, '思普PLM中数据导入到华天PLM中', '将思普导出的数据经过整理后，按照华天PLM要求的格式导入到华天PLM中', '4个工作日', '', '', '', '', '', ''],
      ['', 2, '上线方案及计划编制，与客户讨论确认', '系统测试完成后，需要正式使用系统开展日常工作，对于上线期间如何对利用系统开展工作，甲乙双方进行确认。', '3 个工作日', '', '', '否', '', '仁洁智能、华天软件', ''],
      ['', 3, '系统上线自检', '系统管理员对系统进行检验，对上线支撑的系统功能和数据是否满足上线条件。', '1个工作日', '', '', '否', '', '仁洁智能、华天软件', ''],
      ['', 4, '召开上线启动会', '召开上线动员会，业务部门相关领导对用户进行上线动员，及对上线用户提出要求。', '0.5个工作日', '', '', '是', '', '仁洁智能、华天软件', ''],
      ['', 5, '系统上线试运行', '业务部门相关人员按上方案约定范围，利用系统开展日常工作。', '30个工作日', '', '', '否', '', '仁洁智能', ''],
      ['项目验收', 1, '与客户沟通确认验收条件及验收流程', '', '7个工作日', '', '', '否', '', '仁洁智能、华天软件', ''],
      ['', 2, '根据技术协议准备项目交付物，交付客户', '', '2个工作日', '', '', '否', '', '华天软件', ''],
      ['', 3, '执行验收，签订验收报告', '', '1个工作日', '', '', '是', '', '仁洁智能、华天软件', '']
    ]
    
    // 创建工作表数据
    const worksheetData = [headers, ...data]
    
    // 创建工作表
    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData)
    
    // 创建工作簿
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, '计划')
    
    // 导出文件
    XLSX.writeFile(workbook, '项目计划模板.xlsx')
    ElMessage.success('模板导出成功')
  } catch (error) {

    ElMessage.error('导出模板失败')
  }
}

const handleExportProjectPlan = async () => {
  try {
    if (projectPlanList.value.length === 0) {
      ElMessage.warning('暂无项目计划数据可导出')
      return
    }
    
    // 格式化日期为 yyyy-mm-dd 格式
    const formatDate = (dateStr) => {
      if (!dateStr) return ''
      const date = new Date(dateStr)
      if (isNaN(date.getTime())) return dateStr
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      return `${year}-${month}-${day}`
    }
    
    // 第二行：表头（与模板一致）
    const headers = [
      '项目阶段',
      '序号',
      '任务名称',
      '主要工作内容',
      '工期',
      '计划开始时间',
      '计划完成时间',
      '里程碑任务',
      '任务完成百分比',
      '任务主体',
      '备注'
    ]
    
    // 处理数据行，按阶段分组
    const dataRows = []
    let currentPhase = ''
    let phaseStartRow = 0
    let phaseRowCount = 0
    let phaseOrderIndex = 1
    const merges = []
    
    projectPlanList.value.forEach((plan, index) => {
      if (plan.phase !== currentPhase) {
        // 结束前一个阶段的合并
        if (currentPhase && phaseRowCount > 1) {
          merges.push({ s: { c: 0, r: phaseStartRow + 2 }, e: { c: 0, r: phaseStartRow + 2 + phaseRowCount - 1 } })
        }
        
        // 开始新阶段
        currentPhase = plan.phase
        phaseStartRow = dataRows.length
        phaseRowCount = 1
        phaseOrderIndex = 1
      } else {
        phaseRowCount++
      }
      
      // 转换完成情况为百分比
      let completionPercent = ''
      if (plan.completion_status === '已完成') {
        completionPercent = '100%'
      } else if (plan.completion_status === '进行中') {
        completionPercent = '50%'
      }
      
      // 处理工作内容换行：将分号、句号、换行符等替换为 Excel 的换行符
      let taskContent = plan.task_content || ''
      // 替换常见的分隔符为换行符
      taskContent = taskContent
        .replace(/；/g, '\n')  // 中文分号
        .replace(/;/g, '\n')   // 英文分号
        .replace(/。/g, '\n')  // 中文句号
        .replace(/\.\s/g, '\n') // 英文句号加空格
        .replace(/\n\s*/g, '\n') // 清理多余的空格
      
      dataRows.push([
        plan.phase || '',
        phaseOrderIndex++,
        plan.task_name || '',
        taskContent,
        plan.estimated_hours ? `${plan.estimated_hours}个工作日` : '',
        formatDate(plan.start_date),
        formatDate(plan.planned_end_date),
        plan.milestone || '否',
        completionPercent,
        plan.responsible_person || '',
        plan.remarks || ''
      ])
    })
    
    // 处理最后一个阶段的合并
    if (currentPhase && phaseRowCount > 1) {
      merges.push({ s: { c: 0, r: phaseStartRow + 2 }, e: { c: 0, r: phaseStartRow + 2 + phaseRowCount - 1 } })
    }
    
    // 创建工作簿
    const workbook = new ExcelJS.Workbook()
    const worksheet = workbook.addWorksheet('计划')
    
    // 设置列宽
    worksheet.columns = [
      { width: 15 }, // 项目阶段
      { width: 6 },  // 序号
      { width: 20 }, // 任务名称
      { width: 45 }, // 主要工作内容（加宽以支持换行）
      { width: 12 }, // 工期
      { width: 15 }, // 计划开始时间
      { width: 15 }, // 计划完成时间
      { width: 10 }, // 里程碑任务
      { width: 12 }, // 任务完成百分比
      { width: 18 }, // 任务主体
      { width: 15 }  // 备注
    ]
    
    // 添加标题行（第一行）
    const titleRow = worksheet.addRow(['安徽仁洁智能科技有限公司PLM项目实施计划'])
    titleRow.font = { bold: true, size: 14 }
    titleRow.eachCell((cell) => {
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
    })
    worksheet.mergeCells(1, 1, 1, 11)
    
    // 添加表头行（第二行）
    const headerRow = worksheet.addRow(headers)
    headerRow.font = { bold: true }
    headerRow.eachCell((cell) => {
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
    })
    
    // 添加数据行（从第三行开始）
    dataRows.forEach((rowData, index) => {
      worksheet.addRow(rowData)
    })
    
    // 为每个单元格单独设置样式，确保垂直居中
    for (let rowNum = 1; rowNum <= worksheet.rowCount; rowNum++) {
      const row = worksheet.getRow(rowNum)
      row.eachCell((cell, colNum) => {
        cell.alignment = {
          horizontal: 'center',
          vertical: 'middle',
          wrapText: true
        }
      })
    }
    
    // 设置合并单元格
    merges.forEach(merge => {
      const startRow = merge.s.r + 1
      const startCol = merge.s.c + 1
      const endRow = merge.e.r + 1
      const endCol = merge.e.c + 1
      worksheet.mergeCells(startRow, startCol, endRow, endCol)
      
      // 确保合并单元格也有垂直居中样式
      const mergedCell = worksheet.getCell(startRow, startCol)
      mergedCell.alignment = {
        horizontal: 'center',
        vertical: 'middle',
        wrapText: true
      }
    })
    
    // 导出文件
    const fileName = `${project.value.name || '项目'}计划数据.xlsx`
    const buffer = await workbook.xlsx.writeBuffer()
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = fileName
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    
    ElMessage.success('项目计划数据导出成功')
  } catch (error) {

    ElMessage.error('导出项目计划失败')
  }
}

watch(previewDialogVisible, (val) => {
  if (!val) {
    previewFileData.value = null
  }
})

watch(
  () => route.params.id,
  (id) => {
    if (id !== undefined && id !== null && String(id) !== '') {
      loadCollaborators()
    }
  },
  { immediate: true }
)

onMounted(() => {
  loadProject()
  loadSystemUsers()
  loadProjectMembers()
  loadAllMembers()
  loadProjectData()
  loadProjectFiles()
  loadProjectPlan()
})
</script>

<style scoped>
.collab-card {
  margin-top: 16px;
  border: 1px solid #ebeef5;
}
.collab-hint {
  margin: 0 0 12px;
  font-size: 13px;
  color: #606266;
  line-height: 1.6;
}
.collab-invite {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}
.collab-op-placeholder {
  color: #c0c4cc;
  font-size: 12px;
}

.project-detail-view {
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 20px;
  box-sizing: border-box;
  overflow: hidden;
}

.page-header {
  flex-shrink: 0;
  margin-bottom: 20px;
}

.workflow-card {
  flex-shrink: 0;
  margin-bottom: 20px;
}

.workflow-buttons {
  margin-top: 20px;
  text-align: center;
}

.main-tabs {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.main-tabs :deep(.el-tabs__content) {
  flex: 1;
  overflow: hidden;
}

.main-tabs :deep(.el-tab-pane) {
  height: 100%;
}

.tab-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.tab-card :deep(.el-card__body) {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.table-wrapper {
  flex: 1;
  overflow: auto;
}

.table-wrapper :deep(.el-table) {
  width: 100%;
}

.table-wrapper :deep(.el-table__body-wrapper) {
  overflow: auto;
}

.preview-content {
  min-height: 60vh;
  max-height: 70vh;
}

.image-preview {
  text-align: center;
  padding: 20px;
  max-height: 60vh;
  overflow: auto;
}

.image-preview img {
  max-width: 100%;
  max-height: 70vh;
  object-fit: contain;
}

.pdf-preview, .docx-preview, .other-preview {
  min-height: 500px;
}

.pdf-container {
  display: flex;
  flex-direction: column;
  height: 60vh;
}

.pdf-actions {
  display: flex;
  gap: 12px;
  padding: 12px 16px;
  background: #f7f8fa;
  border-bottom: 1px solid #e5e6eb;
  justify-content: center;
}

.pdf-viewer {
  flex: 1;
  overflow: hidden;
}

.pdf-iframe {
  width: 100%;
  height: 100%;
  border: none;
  background: #f0f0f0;
}

.ppt-container {
  display: flex;
  flex-direction: column;
  height: 60vh;
}

.ppt-actions {
  display: flex;
  gap: 12px;
  padding: 12px 16px;
  background: #f7f8fa;
  border-bottom: 1px solid #e5e6eb;
  justify-content: center;
}

.ppt-viewer {
  flex: 1;
  overflow: hidden;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #f7f8fa;
  border: 1px solid #e5e6eb;
}

.ppt-preview-placeholder {
  text-align: center;
}

.ppt-iframe {
  width: 100%;
  height: 100%;
  border: none;
  background: #f0f0f0;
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

/* 流程进度条样式优化 */
.workflow-card :deep(.el-steps) {
  margin-bottom: 20px;
}

.workflow-card :deep(.el-step__title) {
  font-size: 16px;
  font-weight: 500;
  color: #606266;
}

.workflow-card :deep(.el-step.is-finish .el-step__title) {
  color: #67c23a;
  font-weight: 600;
}

.workflow-card :deep(.el-step.is-active .el-step__title) {
  color: #409eff;
  font-weight: 700;
  font-size: 18px;
}

.workflow-card :deep(.el-step__head) {
  width: 36px;
  height: 36px;
  line-height: 36px;
}

.workflow-card :deep(.el-step.is-finish .el-step__head) {
  background-color: #67c23a;
  border-color: #67c23a;
}

.workflow-card :deep(.el-step.is-active .el-step__head) {
  background-color: #409eff;
  border-color: #409eff;
  width: 40px;
  height: 40px;
  line-height: 40px;
}

.workflow-card :deep(.el-step__icon) {
  font-size: 18px;
}

.workflow-card :deep(.el-step.is-finish .el-step__icon) {
  color: #fff;
}

.workflow-card :deep(.el-step.is-active .el-step__icon) {
  color: #fff;
  font-size: 20px;
}

.workflow-card :deep(.el-step__line) {
  height: 4px;
  background-color: #e6e6e6;
}

.workflow-card :deep(.el-step.is-finish .el-step__line) {
  background-color: #67c23a;
}

/* 已选文件区域滚动样式 */
.selected-files-container {
  max-height: 150px;
  overflow-y: auto;
  border: 1px solid #e5e7eb;
  border-radius: 4px;
  padding: 8px;
}

/* Word文档预览样式 */
.docx-preview {
  height: 60vh;
}

.docx-container {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.docx-toolbar {
  display: flex;
  align-items: center;
  padding: 8px 16px;
  background: #f7f8fa;
  border-bottom: 1px solid #e5e6eb;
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
  overflow: auto;
  padding: 0;
  background: #fff;
}

.docx-content :deep(.docx-doc) {
  display: inline-block;
  margin: 0 auto;
  line-height: 1.6;
}

/* Markdown预览样式 */
.markdown-preview {
  height: 60vh;
}

.markdown-container {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.markdown-toolbar {
  display: flex;
  align-items: center;
  padding: 8px 16px;
  background: #f7f8fa;
  border-bottom: 1px solid #e5e6eb;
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
  overflow: auto;
  padding: 0;
  background: #fff;
  line-height: 1.6;
}

.markdown-content :deep(*) {
  display: inline-block;
  max-width: 100%;
}

.markdown-content :deep(h1),
.markdown-content :deep(h2),
.markdown-content :deep(h3),
.markdown-content :deep(h4),
.markdown-content :deep(h5),
.markdown-content :deep(h6) {
  margin-top: 24px;
  margin-bottom: 16px;
  font-weight: 600;
  line-height: 1.25;
}

.markdown-content :deep(h1) {
  font-size: 2em;
  border-bottom: 1px solid #eaecef;
  padding-bottom: 0.3em;
}

.markdown-content :deep(h2) {
  font-size: 1.5em;
  border-bottom: 1px solid #eaecef;
  padding-bottom: 0.3em;
}

.markdown-content :deep(h3) {
  font-size: 1.25em;
}

.markdown-content :deep(h4) {
  font-size: 1em;
}

.markdown-content :deep(p) {
  margin-top: 0;
  margin-bottom: 16px;
}

.markdown-content :deep(ul),
.markdown-content :deep(ol) {
  padding-left: 2em;
  margin-top: 0;
  margin-bottom: 16px;
}

.markdown-content :deep(code) {
  padding: 0.2em 0.4em;
  margin: 0;
  font-size: 85%;
  background-color: rgba(27, 31, 35, 0.05);
  border-radius: 3px;
  font-family: SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
}

.markdown-content :deep(pre) {
  background-color: #f6f8fa;
  padding: 16px;
  border-radius: 3px;
  overflow: auto;
  margin-top: 0;
  margin-bottom: 16px;
}

.markdown-content :deep(pre code) {
  background-color: transparent;
  padding: 0;
  font-size: 100%;
}

.markdown-content :deep(a) {
  color: #0366d6;
  text-decoration: none;
}

.markdown-content :deep(a:hover) {
  text-decoration: underline;
}

.markdown-content :deep(blockquote) {
  padding: 0 1em;
  color: #6a737d;
  border-left: 0.25em solid #dfe2e5;
  margin-top: 0;
  margin-bottom: 16px;
}

.markdown-content :deep(table) {
  border-collapse: collapse;
  width: 100%;
  margin-bottom: 16px;
}

.markdown-content :deep(table th),
.markdown-content :deep(table td) {
  padding: 6px 13px;
  border: 1px solid #dfe2e5;
}

.markdown-content :deep(table tr) {
  background-color: #fff;
  border-top: 1px solid #c6cbd1;
}

.markdown-content :deep(table tr:nth-child(2n)) {
  background-color: #f6f8fa;
}

/* 文本文件预览样式 */
.text-preview {
  height: 60vh;
}

.text-container {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.text-toolbar {
  display: flex;
  align-items: center;
  padding: 8px 16px;
  background: #f7f8fa;
  border-bottom: 1px solid #e5e6eb;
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
  overflow: auto;
  padding: 0;
  background: #fff;
  font-family: 'Courier New', Courier, monospace;
  font-size: 14px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
}

/* 对话框内容固定高度 */
:deep(.el-dialog__body) {
  max-height: 60vh;
  overflow-y: auto;
}

/* 响应式适配 */
@media (max-width: 1680px) {
  .project-detail-view {
    padding: 15px;
  }
  
  .page-header {
    margin-bottom: 15px;
  }
  
  .workflow-card {
    margin-bottom: 15px;
  }
  
  .workflow-buttons {
    margin-top: 15px;
  }
  
  .workflow-card :deep(.el-step__title) {
    font-size: 15px;
  }
  
  .workflow-card :deep(.el-step.is-active .el-step__title) {
    font-size: 17px;
  }
}

@media (max-width: 1440px) {
  .project-detail-view {
    padding: 12px;
  }
  
  .page-header {
    margin-bottom: 12px;
  }
  
  .workflow-card {
    margin-bottom: 12px;
  }
  
  .workflow-buttons {
    margin-top: 12px;
  }
  
  .workflow-card :deep(.el-step__title) {
    font-size: 14px;
  }
  
  .workflow-card :deep(.el-step.is-active .el-step__title) {
    font-size: 16px;
  }
  
  .workflow-card :deep(.el-step__head) {
    width: 32px;
    height: 32px;
    line-height: 32px;
  }
  
  .workflow-card :deep(.el-step.is-active .el-step__head) {
    width: 36px;
    height: 36px;
    line-height: 36px;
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
  .project-detail-view {
    padding: 10px;
  }
  
  .page-header {
    margin-bottom: 10px;
  }
  
  .workflow-card {
    margin-bottom: 10px;
  }
  
  .workflow-buttons {
    margin-top: 10px;
  }
  
  .workflow-card :deep(.el-step__title) {
    font-size: 13px;
  }
  
  .workflow-card :deep(.el-step.is-active .el-step__title) {
    font-size: 15px;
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
  
  .preview-content {
    min-height: 50vh;
    max-height: 60vh;
  }
  
  .pdf-container, .ppt-container, .excel-viewer-container {
    height: 50vh;
  }
}

@media (max-width: 1280px) {
  .project-detail-view {
    padding: 8px;
  }
  
  .page-header {
    margin-bottom: 8px;
  }
  
  .workflow-card {
    margin-bottom: 8px;
  }
  
  .workflow-buttons {
    margin-top: 8px;
  }
  
  .workflow-card :deep(.el-step__title) {
    font-size: 12px;
  }
  
  .workflow-card :deep(.el-step.is-active .el-step__title) {
    font-size: 14px;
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
  
  .preview-content {
    min-height: 45vh;
    max-height: 55vh;
  }
  
  .pdf-container, .ppt-container, .excel-viewer-container {
    height: 45vh;
  }
}

@media (max-width: 1024px) {
  .project-detail-view {
    padding: 6px;
  }
  
  .page-header {
    margin-bottom: 6px;
  }
  
  .workflow-card {
    margin-bottom: 6px;
  }
  
  .workflow-buttons {
    margin-top: 6px;
  }
  
  .workflow-card :deep(.el-step__title) {
    font-size: 11px;
  }
  
  .workflow-card :deep(.el-step.is-active .el-step__title) {
    font-size: 13px;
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
  
  .preview-content {
    min-height: 40vh;
    max-height: 50vh;
  }
  
  .pdf-container, .ppt-container, .excel-viewer-container {
    height: 40vh;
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
</style>
