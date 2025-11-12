import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useNavigate } from 'react-router-dom'
import './Settings.css'

interface ApiSettings {
  aliyunBailianApiKey?: string;
}

interface UserPreferences {
  // 保持空接口，因为不再有用户可配置的偏好设置
}

const Settings = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  
  const [apiSettings, setApiSettings] = useState<ApiSettings>({})
  // 不再需要用户偏好设置状态，使用硬编码的默认值
  const defaultPreferences = {
    theme: 'light',
    notifications: true,
    autoSave: true
  }
  
  const [showPassword, setShowPassword] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState({
    type: 'success' | 'error' | 'info' | null,
    text: ''
  })

  // 加载设置和应用主题
  useEffect(() => {
    loadSettings()
    // 使用默认的浅色主题
    applyDefaultTheme()
  }, [])

  // 加载设置
  const loadSettings = () => {
    try {
      // 从localStorage加载API设置
      const savedApiSettings = localStorage.getItem('apiSettings')
      if (savedApiSettings) {
        const parsedSettings = JSON.parse(savedApiSettings);
        // 过滤掉科大讯飞相关配置
        const filteredSettings = Object.fromEntries(
          Object.entries(parsedSettings).filter(([key]) => 
            !key.includes('xunfei')
          )
        );
        setApiSettings(filteredSettings);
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
      // 只保存API设置到localStorage
      localStorage.setItem('apiSettings', JSON.stringify(apiSettings))
      
      showMessage('success', '设置已保存')
    } catch (error) {
      console.error('保存设置失败:', error)
      showMessage('error', '保存设置失败')
    } finally {
      setIsSaving(false)
    }
  }

  // 应用默认的浅色主题
  const applyDefaultTheme = () => {
    const root = document.documentElement
    root.classList.add('light-theme')
    root.classList.remove('dark-theme')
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

  // 移除用户偏好变更处理函数，因为不再需要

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


          </div>

          {/* 已移除所有偏好设置相关内容，系统默认使用浅色模式和自动保存功能 */}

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