
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useTravelPlan } from '../contexts/TravelPlanContext'
import { TravelPlan } from '../types'
import './Home.css'

const Home = () => {
  const { user } = useAuth()
  const { plans } = useTravelPlan()

  // 模拟数据 - 当用户未登录或没有计划时显示
  const mockPlans = [
    {
      id: 'mock1',
      title: '东京5日游',
      destination: '日本东京',
      startDate: new Date('2024-01-15'),
      endDate: new Date('2024-01-19'),
      budget: 10000
    },
    {
      id: 'mock2',
      title: '巴黎艺术之旅',
      destination: '法国巴黎',
      startDate: new Date('2024-02-10'),
      endDate: new Date('2024-02-17'),
      budget: 15000
    },
    {
      id: 'mock3',
      title: '泰国海岛度假',
      destination: '泰国普吉岛',
      startDate: new Date('2024-03-20'),
      endDate: new Date('2024-03-27'),
      budget: 8000
    }
  ]

  // 显示的计划列表
  const displayPlans: Array<TravelPlan | { id: string; title: string; destination: string; startDate: Date; endDate: Date; budget: number }> = user ? plans : mockPlans

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('zh-CN')
  }

  const calculateDays = (start: Date | string, end: Date | string) => {
    const diffTime = Math.abs(new Date(end).getTime() - new Date(start).getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1
    return diffDays
  }

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-content">
          <h1 className="hero-title">智能旅行助手</h1>
          <span className="hero-subtitle">轻松规划您的完美旅程</span>
          <div className="hero-actions">
            {user ? (
              <>
                <Link to="/plan" className="btn btn-primary btn-lg">
                  创建新行程
                </Link>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-primary btn-lg">
                  登录开始规划
                </Link>
                <Link to="/register" className="btn btn-secondary btn-lg">
                  免费注册
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="features">
        <div className="container">
          <h2 className="section-title">核心功能</h2>
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">🧠</div>
              <h3 className="feature-title">智能行程规划</h3>
              <p className="feature-description">
                通过AI了解您的需求，自动生成个性化旅行路线，包括交通、住宿、景点等详细信息。
              </p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">💰</div>
              <h3 className="feature-title">费用预算管理</h3>
              <p className="feature-description">
                AI进行预算分析，记录旅行开销，帮助您更好地控制旅行支出。
              </p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🗣️</div>
              <h3 className="feature-title">语音交互</h3>
              <p className="feature-description">
                支持语音输入旅行需求，让旅行规划更加便捷自然。
              </p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">📱</div>
              <h3 className="feature-title">云端同步</h3>
              <p className="feature-description">
                旅行计划云端同步，多设备查看修改，随时随地管理您的旅程。
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="plans-section">
        <div className="container">
          <h2 className="section-title">{user ? '我的旅行计划' : '推荐行程'}</h2>
          {displayPlans.length === 0 ? (
            <div className="no-plans">
              <p>还没有创建任何旅行计划，快来创建您的第一个行程吧！</p>
              <Link to="/plan" className="btn btn-primary">创建行程</Link>
            </div>
          ) : (
            <div className="plans-grid">
              {displayPlans.map((plan) => (
                <div key={plan.id} className="plan-card">
                  <Link to={user ? `/plan/${plan.id}` : '/login'} className="plan-link">
                    <h3 className="plan-title">{plan.title}</h3>
                    <p className="plan-destination">{plan.destination}</p>
                    <div className="plan-info">
                      <span className="plan-date">
                        {formatDate(plan.startDate)} - {formatDate(plan.endDate)}
                      </span>
                      <span className="plan-duration">{calculateDays(plan.startDate, plan.endDate)}天</span>
                    </div>
                    <div className="plan-budget">
                      预算：¥{plan.budget.toLocaleString()}
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

export default Home