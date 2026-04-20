export function validateUsername(_rule, value, callback) {
  if (value === undefined || value === null || String(value).trim() === '') {
    callback(new Error('请输入用户名'))
    return
  }
  const s = String(value).trim()
  if (s.length > 6) {
    callback(new Error('用户名最多6个字符'))
    return
  }
  if (!/^[\u4e00-\u9fa5a-zA-Z]+$/.test(s)) {
    callback(new Error('仅支持中文或英文字母'))
    return
  }
  callback()
}

export function validatePassword(_rule, value, callback) {
  if (value === undefined || value === null || value === '') {
    callback(new Error('请输入密码'))
    return
  }
  const p = String(value)
  if (p.length > 10) {
    callback(new Error('密码最多10位'))
    return
  }
  if (!/^[a-zA-Z0-9]+$/.test(p)) {
    callback(new Error('密码仅支持数字与英文字母'))
    return
  }
  const onlyDigits = /^[0-9]+$/.test(p)
  const onlyLetters = /^[a-zA-Z]+$/.test(p)
  const mixed = /[0-9]/.test(p) && /[a-zA-Z]/.test(p)
  if (!onlyDigits && !onlyLetters && !mixed) {
    callback(new Error('密码需为纯数字、纯英文，或英文与数字组合'))
    return
  }
  callback()
}
