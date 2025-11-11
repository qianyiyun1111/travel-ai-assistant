import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { User } from '../types'

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth必须在AuthProvider内使用')
  }
  return context
}

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // 模拟从localStorage加载用户信息
  useEffect(() => {
    const storedUser = localStorage.getItem('user')
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser))
      } catch (error) {
        localStorage.removeItem('user')
      }
    }
    setIsLoading(false)
  }, [])

  const login = async (email: string, password: string) => {
    // 这里应该调用实际的认证API
    // 目前使用模拟数据
    setIsLoading(true)
    try {
      // 模拟API延迟
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      // 简单的验证逻辑
      if (!email || !password) {
        throw new Error('请输入邮箱和密码')
      }
      
      const mockUser: User = {
        id: '1',
        email,
        createdAt: new Date()
      }
      
      setUser(mockUser)
      localStorage.setItem('user', JSON.stringify(mockUser))
    } catch (error) {
      console.error('登录失败:', error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const register = async (email: string, password: string) => {
    // 这里应该调用实际的注册API
    setIsLoading(true)
    try {
      // 模拟API延迟
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      // 简单的验证逻辑
      if (!email || !password || password.length < 6) {
        throw new Error('邮箱不能为空，密码长度至少为6位')
      }
      
      // 注册成功后自动登录
      await login(email, password)
    } catch (error) {
      console.error('注册失败:', error)
      throw error
    }
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem('user')
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}