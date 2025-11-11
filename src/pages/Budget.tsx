import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useTravelPlan } from '../contexts/TravelPlanContext'
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition'
import { Expense } from '../types'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts'
import { analyzeBudget, BudgetAnalysis } from '../services/aiService'
import './Budget.css'

const Budget = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { plans, expenses, addExpense, updateExpense, deleteExpense, getExpensesByPlanId } = useTravelPlan()
  
  const [selectedPlanId, setSelectedPlanId] = useState(id || '')
  const [planExpenses, setPlanExpenses] = useState<Expense[]>([])
  const [newExpense, setNewExpense] = useState({
    date: '',
    category: '餐饮',
    amount: '',
    description: ''
  })
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [budgetAnalysis, setBudgetAnalysis] = useState<BudgetAnalysis | null>(null)
  const [analysisError, setAnalysisError] = useState<string>('')
  
  // 语音识别
  const { transcript, listening, resetTranscript, startListening, stopListening } = useSpeechRecognition({
    continuous: false,
    language: 'zh-CN'
  })

  // 预算类别选项
  const categories = ['餐饮', '交通', '住宿', '景点门票', '购物', '娱乐', '其他']
  
  // 图表颜色
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d', '#ffc658']

  // 加载计划费用
  useEffect(() => {
    if (selectedPlanId) {
      const expenses = getExpensesByPlanId(selectedPlanId)
      setPlanExpenses(expenses)
    }
  }, [selectedPlanId, expenses, getExpensesByPlanId])

  // 处理语音输入
  useEffect(() => {
    if (transcript) {
      parseExpenseSpeech(transcript)
    }
  }, [transcript])

  // 解析费用语音输入
  const parseExpenseSpeech = (text: string) => {
    const lowerText = text.toLowerCase()
    
    // 提取金额
    const amountPattern = /(\d+(?:\.\d+)?)元/
    const amountMatch = lowerText.match(amountPattern)
    if (amountMatch) {
      setNewExpense(prev => ({ ...prev, amount: amountMatch[1] }))
    }
    
    // 提取类别
    for (const category of categories) {
      if (lowerText.includes(category.toLowerCase())) {
        setNewExpense(prev => ({ ...prev, category }))
        break
      }
    }
    
    // 提取描述（简单处理，取整句话）
    setNewExpense(prev => ({ ...prev, description: text }))
  }

  // 处理语音按钮点击
  const handleSpeechClick = () => {
    if (listening) {
      stopListening()
    } else {
      resetTranscript()
      startListening()
    }
  }

  // 添加费用
  const handleAddExpense = async () => {
    if (!user || !selectedPlanId) {
      alert('请选择一个旅行计划')
      return
    }

    // 验证输入
    if (!newExpense.date || !newExpense.amount || parseFloat(newExpense.amount) <= 0) {
      alert('请填写有效的日期和金额')
      return
    }

    setIsSubmitting(true)
    try {
      await addExpense({
        planId: selectedPlanId,
        date: new Date(newExpense.date),
        category: newExpense.category,
        amount: parseFloat(newExpense.amount),
        description: newExpense.description
      })
      
      // 重置表单
      setNewExpense({
        date: '',
        category: '餐饮',
        amount: '',
        description: ''
      })
      
      alert('费用记录添加成功！')
    } catch (error) {
      console.error('添加费用失败:', error)
      alert('添加费用失败，请重试')
    } finally {
      setIsSubmitting(false)
    }
  }

  // 删除费用
  const handleDeleteExpense = async (expenseId: string) => {
    if (window.confirm('确定要删除这条费用记录吗？')) {
      try {
        await deleteExpense(expenseId)
        alert('费用记录删除成功！')
      } catch (error) {
        console.error('删除费用失败:', error)
        alert('删除费用失败，请重试')
      }
    }
  }

  // 计算统计数据
  const totalAmount = planExpenses.reduce((sum, expense) => sum + expense.amount, 0)
  const plan = plans.find(p => p.id === selectedPlanId)
  const budgetRemaining = plan ? Math.max(0, plan.budget - totalAmount) : 0
  const budgetUsedPercentage = plan && plan.budget > 0 ? (totalAmount / plan.budget) * 100 : 0

  // 准备图表数据
  const categoryData = categories.map(category => {
    const categoryAmount = planExpenses
      .filter(expense => expense.category === category)
      .reduce((sum, expense) => sum + expense.amount, 0)
    return {
      name: category,
      value: categoryAmount
    }
  }).filter(item => item.value > 0)

  // 格式化数字
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount)
  }
  
  // AI预算分析
  const handleAnalyzeBudget = async () => {
    if (!selectedPlanId || !plan || planExpenses.length === 0) {
      alert('请选择旅行计划并添加费用记录')
      return
    }
    
    setIsAnalyzing(true)
    setAnalysisError('')
    
    try {
      const analysis = await analyzeBudget({
        destination: plan.destination,
        days: plan.days,
        budget: plan.budget,
        peopleCount: plan.peopleCount || 1,
        expenses: planExpenses.map(expense => ({
          category: expense.category,
          amount: expense.amount,
          description: expense.description,
          date: new Date(expense.date).toISOString().split('T')[0]
        }))
      })
      
      setBudgetAnalysis(analysis)
    } catch (error) {
      console.error('预算分析失败:', error)
      setAnalysisError(error instanceof Error ? error.message : '预算分析失败，请重试')
    } finally {
      setIsAnalyzing(false)
    }
  }

  return (
    <div className="budget-page">
      <h1 className="page-title">费用管理</h1>
      
      <div className="budget-summary-section card">
        <h2 className="section-title">预算概览</h2>
        
        <div className="plan-selector">
          <label htmlFor="planId">选择旅行计划：</label>
          <select
            id="planId"
            value={selectedPlanId}
            onChange={(e) => setSelectedPlanId(e.target.value)}
            className="input"
          >
            <option value="">-- 请选择计划 --</option>
            {plans.map(plan => (
              <option key={plan.id} value={plan.id}>
                {plan.title} - {plan.destination}
              </option>
            ))}
          </select>
        </div>

        {selectedPlanId && plan && (
          <>
            <div className="summary-grid">
              <div className="summary-card">
                <h3>总预算</h3>
                <p className="summary-amount total-budget">{formatCurrency(plan.budget)}</p>
              </div>
              <div className="summary-card">
                <h3>已花费</h3>
                <p className="summary-amount spent">{formatCurrency(totalAmount)}</p>
              </div>
              <div className="summary-card">
                <h3>剩余预算</h3>
                <p className="summary-amount remaining">{formatCurrency(budgetRemaining)}</p>
              </div>
            </div>

            <div className="budget-progress">
              <div className="progress-label">
                <span>预算使用进度</span>
                <span>{budgetUsedPercentage.toFixed(1)}%</span>
              </div>
              <div className="progress-bar">
                <div 
                  className="progress-fill"
                  style={{ width: `${Math.min(budgetUsedPercentage, 100)}%` }}
                ></div>
              </div>
              {budgetUsedPercentage > 100 && (
                <div className="budget-warning">⚠️ 已超出预算 {formatCurrency(totalAmount - plan.budget)}</div>
              )}
              
              {planExpenses.length > 0 && (
                <button
                  onClick={handleAnalyzeBudget}
                  className="btn btn-secondary"
                  disabled={isAnalyzing}
                  style={{ marginTop: '20px' }}
                >
                  {isAnalyzing ? '分析中...' : 'AI 预算分析'}
                </button>
              )}
            </div>
          </>
        )}
      </div>

      {selectedPlanId && (
        <>
          <div className="expense-chart-section card">
            <h2 className="section-title">费用分布</h2>
            {categoryData.length > 0 ? (
              <div className="chart-container">
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatCurrency(value as number)} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="no-data">暂无费用记录</p>
            )}
          </div>

          <div className="expense-form-section card">
            <h2 className="section-title">添加费用记录</h2>
            
            <div className="form-row">
              <div className="form-group form-half">
                <label htmlFor="date">日期 *</label>
                <input
                  type="date"
                  id="date"
                  value={newExpense.date}
                  onChange={(e) => setNewExpense(prev => ({ ...prev, date: e.target.value }))}
                  className="input"
                />
              </div>
              <div className="form-group form-half">
                <label htmlFor="category">类别</label>
                <select
                  id="category"
                  value={newExpense.category}
                  onChange={(e) => setNewExpense(prev => ({ ...prev, category: e.target.value }))}
                  className="input"
                >
                  {categories.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group form-half">
                <label htmlFor="amount">金额（元）*</label>
                <div className="input-with-speech">
                  <input
                    type="number"
                    id="amount"
                    value={newExpense.amount}
                    onChange={(e) => setNewExpense(prev => ({ ...prev, amount: e.target.value }))}
                    placeholder="0.00"
                    className="input"
                    min="0"
                    step="0.01"
                  />
                  <button
                    onClick={handleSpeechClick}
                    className={`speech-btn ${listening ? 'listening' : ''}`}
                    title={listening ? '停止录音' : '语音输入'}>
                    🎤
                  </button>
                </div>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="description">描述</label>
              <textarea
                id="description"
                value={newExpense.description}
                onChange={(e) => setNewExpense(prev => ({ ...prev, description: e.target.value }))}
                placeholder="例如：午餐 - 当地特色餐厅"
                className="input"
                rows={3}
              ></textarea>
              {listening && <span className="listening-indicator">正在聆听...</span>}
            </div>

            <button
              onClick={handleAddExpense}
              className="btn btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? '添加中...' : '添加费用'}
            </button>
          </div>

          <div className="expense-list-section card">
            <h2 className="section-title">费用记录列表</h2>
            {planExpenses.length === 0 ? (
              <p className="no-data">暂无费用记录</p>
            ) : (
              <div className="expense-table-container">
                <table className="expense-table">
                  <thead>
                    <tr>
                      <th>日期</th>
                      <th>类别</th>
                      <th>金额</th>
                      <th>描述</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {planExpenses
                      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                      .map(expense => (
                        <tr key={expense.id}>
                          <td>{new Date(expense.date).toLocaleDateString('zh-CN')}</td>
                          <td>
                            <span className={`category-badge ${expense.category}`}>
                              {expense.category}
                            </span>
                          </td>
                          <td>{formatCurrency(expense.amount)}</td>
                          <td>{expense.description}</td>
                          <td>
                            <button
                              onClick={() => handleDeleteExpense(expense.id)}
                              className="btn-delete"
                            >
                              删除
                            </button>
                          </td>
                        </tr>
                      ))
                    }
                  </tbody>
                </table>
              </div>
            )}
          </div>
          
          {/* AI预算分析结果 */}
          {budgetAnalysis && (
            <div className="budget-analysis-section card">
              <h2 className="section-title">AI 预算分析结果</h2>
              
              {analysisError && (
                <div className="error-message">{analysisError}</div>
              )}
              
              <div className="analysis-summary">
                {budgetAnalysis.budgetHealthScore !== undefined && (
                  <div className="health-score">
                    <h3>预算健康评分</h3>
                    <div className="score-display">
                      <span className={`score ${budgetAnalysis.budgetHealthScore > 70 ? 'good' : budgetAnalysis.budgetHealthScore > 40 ? 'warning' : 'danger'}`}>
                        {budgetAnalysis.budgetHealthScore}
                      </span>
                      <span className="score-label">/ 100</span>
                    </div>
                    <p className="score-description">
                      {budgetAnalysis.budgetHealthScore > 70 ? '预算管理良好' : 
                       budgetAnalysis.budgetHealthScore > 40 ? '预算使用较紧张' : '预算使用存在风险'}
                    </p>
                  </div>
                )}
                
                {budgetAnalysis.expenseEfficiency && (
                  <div className="efficiency">
                    <h3>支出效率</h3>
                    <p className={`efficiency-status ${budgetAnalysis.expenseEfficiency}`}>
                      {budgetAnalysis.expenseEfficiency}
                    </p>
                  </div>
                )}
              </div>
              
              {budgetAnalysis.warningFlags.length > 0 && (
                <div className="warning-section">
                  <h3>⚠️ 注意事项</h3>
                  <ul className="warning-list">
                    {budgetAnalysis.warningFlags.map((flag, index) => (
                      <li key={index}>{flag}</li>
                    ))}
                  </ul>
                </div>
              )}
              
              <div className="recommendations-section">
                <h3>💡 优化建议</h3>
                <ul className="recommendations-list">
                  {budgetAnalysis.recommendations.map((rec, index) => (
                    <li key={index}>{rec}</li>
                  ))}
                </ul>
              </div>
              
              <div className="savings-section">
                <h3>💰 省钱技巧</h3>
                <ul className="savings-list">
                  {budgetAnalysis.savingsTips.map((tip, index) => (
                    <li key={index}>{tip}</li>
                  ))}
                </ul>
              </div>
              
              {budgetAnalysis.spendingByCategory && budgetAnalysis.spendingByCategory.length > 0 && (
                <div className="category-analysis">
                  <h3>类别支出分析</h3>
                  <div className="category-list">
                    {budgetAnalysis.spendingByCategory.map((item, index) => (
                      <div key={index} className="category-item">
                        <span className="category-name">{item.category}</span>
                        <span className="category-amount">{formatCurrency(item.amount)}</span>
                        <span className="category-percentage">({item.percentage}%)</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {budgetAnalysis.dailySpendingTrend && budgetAnalysis.dailySpendingTrend.length > 0 && (
                <div className="daily-trend">
                  <h3>每日支出趋势</h3>
                  <div className="trend-list">
                    {budgetAnalysis.dailySpendingTrend.map((day, index) => (
                      <div key={index} className="trend-item">
                        <span className="trend-date">{day.date}</span>
                        <span className="trend-amount">{formatCurrency(day.amount)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default Budget