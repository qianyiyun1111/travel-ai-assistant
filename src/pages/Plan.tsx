import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useTravelPlan } from '../contexts/TravelPlanContext'
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition'
import { TravelPlan, Activity, ItineraryDay } from '../types'
import { generateItinerary } from '../services/aiService'
import './Plan.css'

const Plan = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { plans, currentPlan, setCurrentPlan, createPlan, updatePlan } = useTravelPlan()
  
  // 表单状态
  const [formData, setFormData] = useState({
    title: '',
    destination: '',
    startDate: '',
    endDate: '',
    budget: '',
    peopleCount: '1',
    preferences: ''
  })
  
  // 行程生成状态
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedItinerary, setGeneratedItinerary] = useState<ItineraryDay[]>([])
  
  // 语音识别配置
  const { transcript, listening, resetTranscript, startListening, stopListening } = useSpeechRecognition({
    continuous: false,
    language: 'zh-CN'
  })

  // 检查浏览器支持
  useEffect(() => {
    if (!SpeechRecognition.browserSupportsSpeechRecognition()) {
      console.warn('当前浏览器不支持语音识别功能')
    }
  }, [])

  // 如果有ID，加载现有计划
  useEffect(() => {
    if (id) {
      const plan = plans.find(p => p.id === id)
      if (plan) {
        setCurrentPlan(plan)
        setFormData({
          title: plan.title,
          destination: plan.destination,
          startDate: plan.startDate.toISOString().split('T')[0],
          endDate: plan.endDate.toISOString().split('T')[0],
          budget: plan.budget.toString(),
          peopleCount: plan.peopleCount.toString(),
          preferences: plan.preferences.join(', ')
        })
        setGeneratedItinerary(plan.itinerary)
      }
    }
  }, [id, plans, setCurrentPlan])

  // 处理语音识别结果
  useEffect(() => {
    if (transcript) {
      parseSpeechInput(transcript)
    }
  }, [transcript])

  // 解析语音输入
  const parseSpeechInput = (text: string) => {
    // 简单的语义解析逻辑
    const lowerText = text.toLowerCase()
    
    // 提取目的地
    const destPattern = /去([^，。,\s]+)/
    const destMatch = lowerText.match(destPattern)
    if (destMatch) {
      setFormData(prev => ({ ...prev, destination: destMatch[1] }))
    }
    
    // 提取天数
    const daysPattern = /(\d+)天/
    const daysMatch = lowerText.match(daysPattern)
    if (daysMatch) {
      const days = parseInt(daysMatch[1])
      const startDate = new Date()
      const endDate = new Date()
      endDate.setDate(startDate.getDate() + days - 1)
      setFormData(prev => ({
        ...prev,
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0]
      }))
    }
    
    // 提取预算
    const budgetPattern = /预算(\d+)[万千]?/  
    const budgetMatch = lowerText.match(budgetPattern)
    if (budgetMatch) {
      let budget = parseInt(budgetMatch[1])
      if (lowerText.includes('万')) {
        budget *= 10000
      } else if (lowerText.includes('千')) {
        budget *= 1000
      }
      setFormData(prev => ({ ...prev, budget: budget.toString() }))
    }
    
    // 提取人数
    const peoplePattern = /(\d+)人|干(\d+)人/  
    const peopleMatch = lowerText.match(peoplePattern)
    if (peopleMatch) {
      const people = peopleMatch[1] || peopleMatch[2]
      setFormData(prev => ({ ...prev, peopleCount: people }))
    }
    
    // 提取偏好
    let preferences = []
    if (lowerText.includes('美食') || lowerText.includes('吃')) {
      preferences.push('美食')
    }
    if (lowerText.includes('购物') || lowerText.includes('买')) {
      preferences.push('购物')
    }
    if (lowerText.includes('景点') || lowerText.includes('风景') || lowerText.includes('观光')) {
      preferences.push('景点观光')
    }
    if (lowerText.includes('文化') || lowerText.includes('历史')) {
      preferences.push('文化历史')
    }
    if (lowerText.includes('孩子') || lowerText.includes('家庭') || lowerText.includes('亲子')) {
      preferences.push('亲子')
    }
    if (lowerText.includes('动漫') || lowerText.includes('二次元')) {
      preferences.push('动漫')
    }
    
    if (preferences.length > 0) {
      setFormData(prev => ({ ...prev, preferences: preferences.join(', ') }))
    }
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

  // 生成行程
  const handleGeneratePlan = async () => {
    if (!user) {
      alert('请先登录')
      navigate('/login')
      return
    }

    // 表单验证
    if (!formData.destination || !formData.startDate || !formData.endDate) {
      alert('请填写必要信息：目的地、开始日期和结束日期')
      return
    }

    setIsGenerating(true)
    
    try {
      const startDate = new Date(formData.startDate)
      const endDate = new Date(formData.endDate)
      const dayCount = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1
      
      // 调用AI服务生成行程
      const aiGeneratedItinerary = await generateItinerary({
        destination: formData.destination,
        startDate: formData.startDate,
        endDate: formData.endDate,
        days: dayCount,
        budget: parseFloat(formData.budget) || 0,
        peopleCount: parseInt(formData.peopleCount) || 1,
        preferences: formData.preferences.split(',').map(p => p.trim()).filter(Boolean)
      })
      
      setGeneratedItinerary(aiGeneratedItinerary)
      alert('行程生成成功！')
    } catch (error) {
      console.error('生成行程失败:', error)
      alert('生成行程失败，请确保已配置有效的API密钥')
    } finally {
      setIsGenerating(false)
    }
  }

  // 保存行程
  const handleSavePlan = async () => {
    if (!user) {
      alert('请先登录')
      navigate('/login')
      return
    }

    const planData = {
      title: formData.title || `${formData.destination}旅行`,
      destination: formData.destination,
      startDate: new Date(formData.startDate),
      endDate: new Date(formData.endDate),
      budget: parseFloat(formData.budget) || 0,
      peopleCount: parseInt(formData.peopleCount) || 1,
      preferences: formData.preferences.split(',').map(p => p.trim()).filter(Boolean),
      itinerary: generatedItinerary
    }

    try {
      if (id && currentPlan) {
        await updatePlan(id, planData)
        alert('行程更新成功！')
      } else {
        await createPlan(planData)
        alert('行程创建成功！')
        navigate('/')
      }
    } catch (error) {
      console.error('保存行程失败:', error)
      alert('保存行程失败，请重试')
    }
  }

  // 处理表单输入变化
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  return (
    <div className="plan-page">
      <h1 className="page-title">{id ? '编辑行程' : '创建新行程'}</h1>
      
      <div className="plan-form-section">
        <div className="card">
          <h2 className="section-title">基本信息</h2>
          
          <div className="form-group">
            <label htmlFor="title">行程名称</label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              placeholder="例如：东京5日游"
              className="input"
            />
          </div>

          <div className="form-group">
            <label htmlFor="destination">目的地 *</label>
            <div className="input-with-speech">
              <input
                type="text"
                id="destination"
                name="destination"
                value={formData.destination}
                onChange={handleInputChange}
                placeholder="例如：日本东京"
                className="input"
              />
              <button
                onClick={handleSpeechClick}
                className={`speech-btn ${listening ? 'listening' : ''}`}
                title={listening ? '停止录音' : '语音输入'}
                disabled={!SpeechRecognition.browserSupportsSpeechRecognition()}
              >
                🎤
              </button>
            </div>
            {listening && <span className="listening-indicator">正在聆听...</span>}
            {transcript && <div className="transcript">识别结果: {transcript}</div>}
          </div>

          <div className="form-row">
            <div className="form-group form-half">
              <label htmlFor="startDate">开始日期 *</label>
              <input
                type="date"
                id="startDate"
                name="startDate"
                value={formData.startDate}
                onChange={handleInputChange}
                className="input"
              />
            </div>
            <div className="form-group form-half">
              <label htmlFor="endDate">结束日期 *</label>
              <input
                type="date"
                id="endDate"
                name="endDate"
                value={formData.endDate}
                onChange={handleInputChange}
                className="input"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group form-half">
              <label htmlFor="budget">预算（元）</label>
              <input
                type="number"
                id="budget"
                name="budget"
                value={formData.budget}
                onChange={handleInputChange}
                placeholder="例如：10000"
                className="input"
                min="0"
                step="100"
              />
            </div>
            <div className="form-group form-half">
              <label htmlFor="peopleCount">人数</label>
              <input
                type="number"
                id="peopleCount"
                name="peopleCount"
                value={formData.peopleCount}
                onChange={handleInputChange}
                className="input"
                min="1"
                max="20"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="preferences">旅行偏好（用逗号分隔）</label>
            <input
              type="text"
              id="preferences"
              name="preferences"
              value={formData.preferences}
              onChange={handleInputChange}
              placeholder="例如：美食, 购物, 景点观光, 文化历史, 亲子, 动漫"
              className="input"
            />
          </div>

          <div className="form-actions">
            <button
              onClick={handleGeneratePlan}
              className="btn btn-primary"
              disabled={isGenerating}
            >
              {isGenerating ? (
                <>
                  <span className="loading"></span>
                  生成行程中...
                </>
              ) : (
                '生成行程'
              )}
            </button>
          </div>
        </div>
      </div>

      {generatedItinerary.length > 0 && (
        <div className="itinerary-section">
          <h2 className="section-title">生成的行程</h2>
          
          {generatedItinerary.map((day) => (
            <div key={day.day} className="day-itinerary card">
              <h3 className="day-title">第 {day.day} 天</h3>
              <div className="activities-list">
                {day.activities.map((activity) => (
                  <div key={activity.id} className={`activity ${activity.type}`}>
                    <div className="activity-header">
                      <span className="activity-type-badge">
                        {activity.type === 'attraction' ? '景点' :
                         activity.type === 'restaurant' ? '餐厅' :
                         activity.type === 'transport' ? '交通' :
                         activity.type === 'accommodation' ? '住宿' : '其他'}
                      </span>
                      <h4 className="activity-name">{activity.name}</h4>
                    </div>
                    {activity.description && <div className="activity-description">{activity.description}</div>}
                    {activity.startTime && (
                      <div className="activity-time">
                        {new Date(activity.startTime).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                        {activity.endTime && (
                            <span> - {new Date(activity.endTime).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}</span>
                          )}
                        </div>
                      )}
                    {activity.price && (
                      <div className="activity-price">¥{activity.price}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}

          <div className="form-actions">
            <button onClick={handleSavePlan} className="btn btn-secondary">
              保存行程
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default Plan