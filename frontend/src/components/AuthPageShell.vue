<template>
  <div class="auth-page">
    <div class="auth-bg" aria-hidden="true">
      <div class="auth-bg__orb auth-bg__orb--1" />
      <div class="auth-bg__orb auth-bg__orb--2" />
    </div>
    <div class="auth-inner">
      <el-card class="auth-card" shadow="never">
        <template #header>
          <div class="auth-card-header">
            <h1 class="auth-title">
              <slot name="title" />
            </h1>
            <p v-if="$slots.subtitle" class="auth-subtitle">
              <slot name="subtitle" />
            </p>
          </div>
        </template>
        <div class="auth-body">
          <slot />
        </div>
      </el-card>
    </div>
  </div>
</template>

<style scoped>
.auth-page {
  position: relative;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: clamp(20px, 4vw, 40px);
  overflow: hidden;
  background: linear-gradient(165deg, #eef3fb 0%, #e4ecf8 42%, #dce6f5 100%);
}

.auth-bg {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.auth-bg__orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(64px);
  opacity: 0.55;
}

.auth-bg__orb--1 {
  width: min(420px, 80vw);
  height: min(420px, 80vw);
  top: -12%;
  right: -8%;
  background: radial-gradient(circle at 30% 30%, rgba(64, 158, 255, 0.35), rgba(121, 187, 255, 0.12));
}

.auth-bg__orb--2 {
  width: min(360px, 70vw);
  height: min(360px, 70vw);
  bottom: -10%;
  left: -6%;
  background: radial-gradient(circle at 70% 60%, rgba(103, 194, 58, 0.18), rgba(144, 202, 249, 0.15));
}

.auth-inner {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 420px;
}

.auth-card {
  border-radius: 22px;
  border: 1px solid rgba(255, 255, 255, 0.85);
  background: rgba(255, 255, 255, 0.92);
  box-shadow:
    0 4px 24px rgba(31, 56, 88, 0.08),
    0 24px 48px rgba(31, 56, 88, 0.06),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(10px);
  overflow: hidden;
}

.auth-card :deep(.el-card__header) {
  padding: 22px 26px 12px;
  border-bottom: 1px solid rgba(228, 231, 237, 0.9);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98) 0%, rgba(248, 250, 252, 0.5) 100%);
}

.auth-card :deep(.el-card__body) {
  padding: 8px 26px 26px;
}

.auth-card-header {
  text-align: center;
}

.auth-title {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: #303133;
}

.auth-subtitle {
  margin: 8px 0 0;
  font-size: 13px;
  color: #909399;
  font-weight: 400;
  letter-spacing: 0.02em;
}

.auth-body :deep(.el-form-item) {
  margin-bottom: 18px;
}

.auth-body :deep(.el-form-item:last-child) {
  margin-bottom: 0;
}

.auth-body :deep(.el-form-item__label) {
  font-weight: 500;
  color: #606266;
}

.auth-body :deep(.el-input__wrapper) {
  border-radius: 14px;
  padding: 4px 14px;
  box-shadow: 0 0 0 1px rgba(220, 223, 230, 0.85) inset;
  transition: box-shadow 0.2s ease, transform 0.15s ease;
}

.auth-body :deep(.el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px rgba(192, 204, 218, 0.95) inset;
}

.auth-body :deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px rgba(64, 158, 255, 0.45) inset, 0 0 0 4px rgba(64, 158, 255, 0.12);
}

.auth-body :deep(.auth-btn) {
  width: 100%;
  height: 44px;
  margin-top: 4px;
  border-radius: 14px;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.06em;
}

.auth-body :deep(.auth-footer) {
  text-align: center;
  margin-top: 18px;
  padding-top: 4px;
}

.auth-body :deep(.auth-footer a) {
  color: #409eff;
  text-decoration: none;
  font-size: 14px;
  font-weight: 500;
  transition: color 0.15s ease;
}

.auth-body :deep(.auth-footer a:hover) {
  color: #66b1ff;
  text-decoration: none;
}
</style>
