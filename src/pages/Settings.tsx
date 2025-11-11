import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useNavigate } from 'react-router-dom'
import './Settings.css'

interface ApiSettings {
  aliyunBailianApiKey?: string;
  xunfeiApiKey?: string;
  xunfeiAppId?: string;
  mapApiKey?: string;
}

interface UserPreferences {
  language: string;
  currency: string;
  theme: 'light' | 'dark' | 'auto';
  notifications: boolean;
  autoSave: boolean;
}

const Settings = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  
  const [apiSettings, setApiSettings] = useState<ApiSettings>({})
  const [userPreferences, setUserPreferences] = useState<UserPreferences>({
    language: 'zh-CN',
    currency: 'CNY',
    theme: 'light',
    notifications: true,
    autoSave: true
  })
  
  const [showPassword, setShowPassword] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState({
    type: 'success' | 'error' | 'info' | null,
    text: ''
  })

  // 加载设置
  useEffect(() => {
    loadSettings()
    applyTheme()
  }, [])

  // 加载用户设置
  const loadSettings = () => {
    try {
      // 从localStorage加载API设置
      const savedApiSettings = localStorage.getItem('apiSettings')
      if (savedApiSettings) {
        setApiSettings(JSON.parse(savedApiSettings))
      }
      
      // 从localStorage加载用户偏好设置
      const savedPreferences = localStorage.getItem('userPreferences')
      if (savedPreferences) {
        setUserPreferences(JSON.parse(savedPreferences))
      }
    } catch (error) {
      console.error('加载设置失败:', error)
      showMessage('error', '加载设置失败')
    }
  }

  // 保存设置
  const saveSettings = async () => {
    setIsSaving(true)
    try {
      // 保存API设置到localStorage
      localStorage.setItem('apiSettings', JSON.stringify(apiSettings))
      
      // 保存用户偏好设置到localStorage
      localStorage.setItem('userPreferences', JSON.stringify(userPreferences))
      
      // 应用主题
      applyTheme()
      
      showMessage('success', '设置已保存')
    } catch (error) {
      console.error('保存设置失败:', error)
      showMessage('error', '保存设置失败')
    } finally {
      setIsSaving(false)
    }
  }

  // 应用主题
  const applyTheme = () => {
    const root = document.documentElement
    
    if (userPreferences.theme === 'dark' || 
        (userPreferences.theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      root.classList.add('dark-theme')
      root.classList.remove('light-theme')
    } else {
      root.classList.add('light-theme')
      root.classList.remove('dark-theme')
    }
  }

  // 显示消息
  const showMessage = (type: 'success' | 'error' | 'info', text: string) => {
    setMessage({ type, text })
    setTimeout(() => {
      setMessage({ type: null, text: '' })
    }, 3000)
  }

  // 处理API设置变更
  const handleApiSettingChange = (key: keyof ApiSettings, value: string) => {
    setApiSettings(prev => ({ ...prev, [key]: value }))
  }

  // 处理用户偏好变更
  const handlePreferenceChange = (key: keyof UserPreferences, value: any) => {
    setUserPreferences(prev => ({ ...prev, [key]: value }))
  }

  // 处理退出登录
  const handleLogout = async () => {
    if (window.confirm('确定要退出登录吗？')) {
      try {
        await logout()
        navigate('/login')
      } catch (error) {
        console.error('退出登录失败:', error)
      }
    }
  }

  // 清除所有设置
  const handleClearSettings = () => {
    if (window.confirm('确定要清除所有设置吗？此操作不可恢复。')) {
      try {
        localStorage.removeItem('apiSettings')
        localStorage.removeItem('userPreferences')
        setApiSettings({})
        setUserPreferences({
          language: 'zh-CN',
          currency: 'CNY',
          theme: 'light',
          notifications: true,
          autoSave: true
        })
        showMessage('success', '所有设置已清除')
      } catch (error) {
        console.error('清除设置失败:', error)
        showMessage('error', '清除设置失败')
      }
    }
  }

  // 生成API密钥建议说明
  const getApiKeyInstructions = (type: string) => {
    switch (type) {
      case 'aliyun':
        return '请访问 阿里云百炼平台 (https://bailian.aliyun.com/) 创建应用并获取 API Key。'
      case 'xunfei':
        return '请访问 科大讯飞开放平台 (https://console.xfyun.cn/app/myapp) 创建应用并获取 API Key 和 App ID。'
      case 'map':
        return '请访问 高德地图开放平台 (https://console.amap.com/dev/key/app) 创建应用并获取 API Key。'
      default:
        return ''
    }
  }

  return (
    <div className="settings-page">
      <h1 className="page-title">设置中心</h1>
      
      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      {!user ? (
        <div className="not-logged-in card">
          <p>请先登录以访问设置页面。</p>
        </div>
      ) : (
        <>
          <div className="settings-card user-profile card">
            <h2 className="section-title">个人资料</h2>
            <div className="profile-info">
              <div className="profile-avatar">
                {user.name?.charAt(0) || 'U'}
              </div>
              <div className="profile-details">
                <div className="info-item">
                  <span className="label">用户名：</span>
                  <span className="value">{user.name || '未设置'}</span>
                </div>
                <div className="info-item">
                  <span className="label">邮箱：</span>
                  <span className="value">{user.email}</span>
                </div>
                <button 
                  className="btn btn-danger logout-btn"
                  onClick={handleLogout}
                >
                  退出登录
                </button>
              </div>
            </div>
          </div>

          <div className="settings-card api-settings card">
            <h2 className="section-title">API 设置</h2>
            <p className="section-description">
              请输入您的 API 密钥以启用相关功能。密钥将存储在您的本地浏览器中，不会上传到服务器。
            </p>
            
            <div className="api-section">
              <h3 className="api-title">阿里云百炼 API（用于智能行程规划和预算分析）</h3>
              <div className="form-group">
                <label htmlFor="aliyunBailianApiKey">API Key</label>
                <div className="input-with-toggle">
                  <input
                    type={showPassword ? "text" : "password"}
                    id="aliyunBailianApiKey"
                    value={apiSettings.aliyunBailianApiKey || ''}
                    onChange={(e) => handleApiSettingChange('aliyunBailianApiKey', e.target.value)}
                    placeholder="请输入阿里云百炼 API Key"
                    className="input"
                  />
                  <button
                    type="button"
                    className="toggle-password"
                    onClick={() => setShowPassword(!showPassword)}
                    title={showPassword ? "隐藏密钥" : "显示密钥"}
                  >
                    {showPassword ? '👁️‍🗨️' : '👁️'}
                  </button>
                </div>
                <p className="api-instruction">{getApiKeyInstructions('aliyun')}</p>
              </div>
            </div>

            <div className="api-section">
              <h3 className="api-title">科大讯飞 API（用于语音识别）</h3>
              <div className="form-group">
                <label htmlFor="xunfeiApiKey">API Key</label>
                <input
                  type={showPassword ? "text" : "password"}
                  id="xunfeiApiKey"
                  value={apiSettings.xunfeiApiKey || ''}
                  onChange={(e) => handleApiSettingChange('xunfeiApiKey', e.target.value)}
                  placeholder="请输入科大讯飞 API Key"
                  className="input"
                />
              </div>
              <div className="form-group">
                <label htmlFor="xunfeiAppId">App ID</label>
                <input
                  type="text"
                  id="xunfeiAppId"
                  value={apiSettings.xunfeiAppId || ''}
                  onChange={(e) => handleApiSettingChange('xunfeiAppId', e.target.value)}
                  placeholder="请输入科大讯飞 App ID"
                  className="input"
                />
                <p className="api-instruction">{getApiKeyInstructions('xunfei')}</p>
              </div>
            </div>

            <div className="api-section">
              <h3 className="api-title">高德地图 API（用于地图服务）</h3>
              <div className="form-group">
                <label htmlFor="mapApiKey">API Key</label>
                <input
                  type={showPassword ? "text" : "password"}
                  id="mapApiKey"
                  value={apiSettings.mapApiKey || ''}
                  onChange={(e) => handleApiSettingChange('mapApiKey', e.target.value)}
                  placeholder="请输入高德地图 API Key"
                  className="input"
                />
                <p className="api-instruction">{getApiKeyInstructions('map')}</p>
              </div>
            </div>
          </div>

          <div className="settings-card preferences card">
            <h2 className="section-title">偏好设置</h2>
            
            <div className="form-group">
              <label htmlFor="language">语言</label>
              <select
                id="language"
                value={userPreferences.language}
                onChange={(e) => handlePreferenceChange('language', e.target.value)}
                className="input"
              >
                <option value="zh-CN">简体中文</option>
                <option value="en-US">English (US)</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="currency">货币单位</label>
              <select
                id="currency"
                value={userPreferences.currency}
                onChange={(e) => handlePreferenceChange('currency', e.target.value)}
                className="input"
              >
                <option value="CNY">人民币 (¥)</option>
                <option value="USD">美元 ($)</option>
                <option value="JPY">日元 (¥)</option>
                <option value="EUR">欧元 (€)</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="theme">主题模式</label>
              <select
                id="theme"
                value={userPreferences.theme}
                onChange={(e) => handlePreferenceChange('theme', e.target.value)}
                className="input"
              >
                <option value="light">浅色模式</option>
                <option value="dark">深色模式</option>
                <option value="auto">跟随系统</option>
              </select>
            </div>

            <div className="form-group checkbox-group">
              <input
                type="checkbox"
                id="notifications"
                checked={userPreferences.notifications}
                onChange={(e) => handlePreferenceChange('notifications', e.target.checked)}
                className="checkbox"
              />
              <label htmlFor="notifications">启用通知提醒</label>
            </div>

            <div className="form-group checkbox-group">
              <input
                type="checkbox"
                id="autoSave"
                checked={userPreferences.autoSave}
                onChange={(e) => handlePreferenceChange('autoSave', e.target.checked)}
                className="checkbox"
              />
              <label htmlFor="autoSave">自动保存行程数据</label>
            </div>
          </div>

          <div className="settings-card actions card">
            <h2 className="section-title">操作</h2>
            <div className="action-buttons">
              <button
                className="btn btn-primary save-btn"
                onClick={saveSettings}
                disabled={isSaving}
              >
                {isSaving ? '保存中...' : '保存设置'}
              </button>
              <button
                className="btn btn-danger clear-btn"
                onClick={handleClearSettings}
              >
                清除所有设置
              </button>
            </div>
          </div>

          <div className="settings-card about card">
            <h2 className="section-title">关于应用</h2>
            <div className="about-content">
              <div className="about-item">
                <span className="label">版本：</span>
                <span className="value">1.0.0</span>
              </div>
              <div className="about-item">
                <span className="label">描述：</span>
                <span className="value">智能旅行助手，让旅行规划更简单。</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default Settings