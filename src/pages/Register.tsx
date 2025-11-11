import React, { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useNavigate, Link } from 'react-router-dom'
import './Register.css'

const Register = () => {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  
  const { register } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    
    // 表单验证
    if (!name || !email || !password || !confirmPassword) {
      setError('请填写所有必填字段')
      return
    }

    if (!/\S+@\S+\.\S+/.test(email)) {
      setError('请输入有效的邮箱地址')
      return
    }

    if (password.length < 8) {
      setError('密码长度至少为8位')
      return
    }

    if (password !== confirmPassword) {
      setError('两次输入的密码不一致')
      return
    }

    setIsSubmitting(true)
    try {
      // 注意：当前实现只需要email和password参数
      await register(email, password)
      navigate('/')
    } catch (err) {
      console.error('注册失败:', err)
      setError('注册失败，请稍后重试')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="register-page">
      <div className="register-container">
        <div className="register-header">
          <h1 className="register-title">智能旅行助手</h1>
          <p className="register-subtitle">创建账号，开始您的智能旅行规划之旅</p>
        </div>

        <div className="register-card">
          <h2 className="card-title">创建新账号</h2>
          <p className="card-subtitle">填写以下信息完成注册</p>

          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="register-form">
            <div className="form-group">
              <label htmlFor="name">用户名 *</label>
              <input
                type="text"
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="请输入您的用户名"
                className="input"
                autoComplete="name"
              />
            </div>

            <div className="form-group">
              <label htmlFor="email">邮箱 *</label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="请输入您的邮箱"
                className="input"
                autoComplete="email"
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">密码 *</label>
              <div className="input-with-toggle">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="请设置密码（至少8位）"
                  className="input"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowPassword(!showPassword)}
                  title={showPassword ? "隐藏密码" : "显示密码"}
                >
                  {showPassword ? '👁️‍🗨️' : '👁️'}
                </button>
              </div>
              <p className="password-hint">密码长度至少为8位，建议包含字母和数字</p>
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">确认密码 *</label>
              <input
                type={showPassword ? 'text' : 'password'}
                id="confirmPassword"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="请再次输入密码"
                className="input"
                autoComplete="new-password"
              />
            </div>

            <div className="form-group checkbox-group">
              <input type="checkbox" id="terms" className="checkbox" />
              <label htmlFor="terms" className="terms-label">
                我已阅读并同意 <a href="#" className="link">服务条款</a> 和 <a href="#" className="link">隐私政策</a>
              </label>
            </div>

            <button
              type="submit"
              className="btn btn-primary register-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? '注册中...' : '立即注册'}
            </button>
          </form>

          <div className="login-link">
            <span>已有账号？</span>
            <Link to="/login" className="link">立即登录</Link>
          </div>
        </div>

        <div className="register-footer">
          <p className="footer-text">
            © {new Date().getFullYear()} 智能旅行助手 | 让旅行更简单
          </p>
        </div>
      </div>
    </div>
  )
}

export default Register