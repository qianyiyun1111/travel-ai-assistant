import { Outlet, Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import './Layout.css'

const Layout = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="layout">
      <header className="header">
        <div className="header-content">
          <h1 className="logo">
            <Link to="/">智能旅行助手</Link>
          </h1>
          <nav className="nav">
            <ul className="nav-list">
              <li><Link to="/" className="nav-link">首页</Link></li>
              <li><Link to="/plan" className="nav-link">创建行程</Link></li>
              <li><Link to="/budget" className="nav-link">费用管理</Link></li>
              {user ? (
                <>
                  <li><Link to="/settings" className="nav-link">设置</Link></li>
                  <li><span className="nav-user">欢迎，{user.email}</span></li>
                  <li><button onClick={handleLogout} className="nav-logout">退出</button></li>
                </>
              ) : (
                <>
                  <li><Link to="/login" className="nav-link">登录</Link></li>
                  <li><Link to="/register" className="nav-link">注册</Link></li>
                </>
              )}
            </ul>
          </nav>
        </div>
      </header>
      <main className="main">
        <div className="container">
          <Outlet />
        </div>
      </main>
      <footer className="footer">
        <div className="container">
          <p>© 2024 智能旅行助手. 保留所有权利.</p>
        </div>
      </footer>
    </div>
  )
}

export default Layout