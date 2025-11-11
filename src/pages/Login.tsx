import React, { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useNavigate, Link } from 'react-router-dom'
import './Login.css'

const Login = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    
    // 表单验证
    if (!email || !password) {
      setError('请填写所有必填字段')
      return
    }

    if (!email.includes('@')) {
      setError('请输入有效的邮箱地址')
      return
    }

    try {
      setIsSubmitting(true)
      await login(email, password)
      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : '登录失败，请重试')
    } finally {
      setIsSubmitting(false)
    }
  }

  const fillDemoAccount = () => {
    setEmail('demo@example.com')
    setPassword('password123')
  }

  return (
    <div className="login-container">
      <div className="login-content">
        <div className="login-header">
          <h1 className="login-title">欢迎回来</h1>
          <p className="login-subtitle">登录您的账户，开始您的智能旅行规划</p>
        </div>

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        <div className="login-form-wrapper">
          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label htmlFor="email" className="form-label">邮箱</label>
              <input
                type="email"
                id="email"
                className="form-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="请输入您的邮箱"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password" className="form-label">密码</label>
              <div className="password-input-wrapper">
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  className="form-input password-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="请输入您的密码"
                  required
                />
                <button
                  type="button"
                  className="toggle-password-btn"
                  onClick={() => setShowPassword(!showPassword)}
                  title={showPassword ? "隐藏密码" : "显示密码"}
                >
                  {showPassword ? "👁️" : "👁️‍🗨️"}
                </button>
              </div>
            </div>

            <div className="form-options">
              <div className="remember-me">
                <input type="checkbox" id="remember" className="checkbox" />
                <label htmlFor="remember">记住我</label>
              </div>
              <a href="#" className="forgot-password">忘记密码？</a>
            </div>

            <button
              type="submit"
              className="btn btn-primary login-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? "登录中..." : "登录"}
            </button>

            <div className="demo-account">
              <p className="demo-label">演示账号：</p>
              <button
                type="button"
                className="btn btn-outline demo-btn"
                onClick={fillDemoAccount}
              >
                填充演示账号信息
              </button>
              <p className="demo-info">
                邮箱：demo@example.com | 密码：password123
              </p>
            </div>
          </form>

          <div className="register-link">
            <span>还没有账号？</span>
            <Link to="/register" className="link">立即注册</Link>
          </div>
        </div>

        <div className="login-footer">
          <p className="footer-text">
            登录即表示您同意我们的
            <a href="#" className="footer-link">服务条款</a>
            和
            <a href="#" className="footer-link">隐私政策</a>
          </p>
        </div>
      </div>
    </div>
  )
}

export default Login