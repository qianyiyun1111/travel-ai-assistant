import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useTravelPlan } from '../contexts/TravelPlanContext'
import { ItineraryDay } from '../types'
import { generateItinerary, extractBudgetAndDays } from '../services/aiService'
import './Plan.css'

const Plan = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { plans, currentPlan, setCurrentPlan, createPlan, updatePlan } = useTravelPlan()
  
  // 表单状态 - 合并为自由文本输入
  const [travelDescription, setTravelDescription] = useState('')
  const [title, setTitle] = useState('')
  
  // 提取的结构化信息
  const [extractedInfo, setExtractedInfo] = useState({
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
  // 移除未使用的状态
  // const [isParsing, setIsParsing] = useState(false)
  
  // 原生Web Speech API状态
  const [transcript, setTranscript] = useState('')
  const [listening, setListening] = useState(false)
  const [speechError, setSpeechError] = useState('')
  const [recognition, setRecognition] = useState<any | null>(null)
  
  // 检查浏览器支持和麦克风权限
  useEffect(() => {
    // 检查浏览器是否支持语音识别
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      setSpeechError('您的浏览器不支持语音识别功能')
    }
    
    // 检查是否已获得麦克风权限
    navigator.mediaDevices.enumerateDevices().then(devices => {
      const microphones = devices.filter(device => device.kind === 'audioinput')
      if (microphones.length === 0) {
        console.warn('未找到可用的麦克风设备')
        setSpeechError('未找到可用的麦克风设备')
      }
    }).catch(err => {
      console.error('检查麦克风权限失败:', err)
      setSpeechError('无法检查麦克风权限，请确保您的浏览器有权限访问麦克风')
    })
  }, [])

  // 如果有ID，加载现有计划
  useEffect(() => {
    if (id) {
      const plan = plans.find(p => p.id === id)
      if (plan) {
        setCurrentPlan(plan)
        setTitle(plan.title)
        // 生成描述文本
        setTravelDescription(`${plan.destination}旅行，${plan.startDate.toLocaleDateString('zh-CN')}到${plan.endDate.toLocaleDateString('zh-CN')}，${plan.peopleCount}人，预算${plan.budget}元，${plan.preferences.join('、')}`)
        setGeneratedItinerary(plan.itinerary)
      }
    }
  }, [id, plans, setCurrentPlan])

  // 解析自然语言文本
  // 移除未使用的函数
  /*
  const parseNaturalLanguage = (text: string) => {
    // 增强的语义解析逻辑
    const lowerText = text.toLowerCase()
    const newExtractedInfo = { ...extractedInfo }
    
    // 提取目的地
    const destPatterns = [
      /去([^，。,\s]+)/,
      /到([^，。,\s]+)/,
      /去(?:哪里)?(?:旅行|旅游|游玩|玩|度假)[^，。,\s]*([^，。,\s]+)/,
      /(?:旅行|旅游|游玩|玩|度假)到?([^，。,\s]+)/
    ]
    
    for (const pattern of destPatterns) {
      const match = lowerText.match(pattern)
      if (match && match[1]) {
        newExtractedInfo.destination = match[1]
        break
      }
    }
    
    // 提取天数或日期范围
    const daysPattern = /(\d+)天/
    const daysMatch = lowerText.match(daysPattern)
    
    const dateRangePattern = /(\d{4})年(\d{1,2})月(\d{1,2})日?\s*到?\s*(\d{4})年(\d{1,2})月(\d{1,2})日?/
    const dateRangeMatch = lowerText.match(dateRangePattern)
    
    if (daysMatch) {
      const days = parseInt(daysMatch[1])
      const startDate = new Date()
      const endDate = new Date()
      endDate.setDate(startDate.getDate() + days - 1)
      newExtractedInfo.startDate = startDate.toISOString().split('T')[0]
      newExtractedInfo.endDate = endDate.toISOString().split('T')[0]
    } else if (dateRangeMatch) {
      const [, y1, m1, d1, y2, m2, d2] = dateRangeMatch
      newExtractedInfo.startDate = `${y1}-${String(m1).padStart(2, '0')}-${String(d1).padStart(2, '0')}`
      newExtractedInfo.endDate = `${y2}-${String(m2).padStart(2, '0')}-${String(d2).padStart(2, '0')}`
    }
    
    // 提取预算
    const budgetPatterns = [
      /预算(\d+)[万千]?/,
      /大约(\d+)[万千]?/,
      /(\d+)[万千]?块/,
      /(\d+)[万千]?元/
    ]
    
    for (const pattern of budgetPatterns) {
      const match = lowerText.match(pattern)
      if (match && match[1]) {
        let budget = parseInt(match[1])
        if (lowerText.includes('万')) {
          budget *= 10000
        } else if (lowerText.includes('千')) {
          budget *= 1000
        }
        newExtractedInfo.budget = budget.toString()
        break
      }
    }
    
    // 提取人数
    const peoplePatterns = [
      /(\d+)人/,
      /共(\d+)人/,
      /(\d+)个人/,
      /(\d+)位/,
      /(\d+)个大人/,
      /(\d+)个孩子/,
      /(\d+)大(\d+)小/
    ]
    
    for (const pattern of peoplePatterns) {
      const match = lowerText.match(pattern)
      if (match) {
        if (match[2]) { // 处理 "几大几小" 格式
          newExtractedInfo.peopleCount = (parseInt(match[1]) + parseInt(match[2])).toString()
        } else {
          newExtractedInfo.peopleCount = match[1]
        }
        break
      }
    }
    
    // 提取偏好
    const preferences: string[] = []
    const preferenceKeywords = [
      { keywords: ['美食', '吃', '餐厅', '小吃', '特色菜'], label: '美食' },
      { keywords: ['购物', '买', '商场', '免税店', '特产'], label: '购物' },
      { keywords: ['景点', '风景', '观光', '游览', '游玩'], label: '景点观光' },
      { keywords: ['文化', '历史', '博物馆', '古迹', '遗址'], label: '文化历史' },
      { keywords: ['孩子', '家庭', '亲子', '儿童'], label: '亲子' },
      { keywords: ['动漫', '二次元', '游戏'], label: '动漫' },
      { keywords: ['自然', '公园', '山水', '户外', '徒步'], label: '自然风光' },
      { keywords: ['休闲', '度假', '放松'], label: '休闲度假' },
      { keywords: ['刺激', '冒险', '极限'], label: '刺激冒险' }
    ]
    
    preferenceKeywords.forEach(item => {
      if (item.keywords.some(keyword => lowerText.includes(keyword))) {
        preferences.push(item.label)
      }
    })
    
    if (preferences.length > 0) {
      newExtractedInfo.preferences = preferences.join(', ')
    }
    
    setExtractedInfo(newExtractedInfo)
  }
  */

  // 初始化语音识别
  useEffect(() => {
    // 检查浏览器是否支持Web Speech API
    if (!('webkitSpeechRecognition' in window)) {
      setSpeechError('您的浏览器不支持Web Speech API，请使用Chrome浏览器')
      return
    }
    
    // 创建语音识别实例
    const SpeechRecognition = (window as any).webkitSpeechRecognition
    const newRecognition = new SpeechRecognition() as any
    
    // 配置识别器
    newRecognition.continuous = false
    newRecognition.interimResults = true
    newRecognition.lang = 'zh-CN'
    
    // 设置事件监听器
    newRecognition.onresult = (event: SpeechRecognitionEvent) => {
      console.log('识别结果事件:', event)
      let finalTranscript = ''
      let interimTranscript = ''
      
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript
        if (event.results[i].isFinal) {
          finalTranscript += transcript
        } else {
          interimTranscript += transcript
        }
      }
      
      // 更新临时结果和最终结果
      const currentTranscript = finalTranscript || interimTranscript
      setTranscript(currentTranscript)
      
      if (finalTranscript) {
        console.log('最终识别结果:', finalTranscript)
        setTravelDescription(finalTranscript)
      }
    }
    
    newRecognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error('语音识别错误:', event)
      setListening(false)
      
      switch (event.error) {
        case 'network':
          setSpeechError('网络错误，请检查您的网络连接')
          break
        case 'not-allowed':
          setSpeechError('麦克风权限被拒绝，请在浏览器设置中允许访问')
          break
        case 'no-speech':
          setSpeechError('未检测到语音，请对着麦克风说话')
          break
        case 'audio-capture':
          setSpeechError('未找到可用的麦克风设备')
          break
        case 'language-not-supported':
          setSpeechError('不支持的语言，请尝试使用英语')
          break
        case 'aborted':
          setSpeechError('语音识别已中断，可能是由于麦克风权限问题或页面操作导致')
          break
        default:
          setSpeechError(`语音识别错误: ${event.error}`)
      }
    }
    
    newRecognition.onstart = () => {
      console.log('语音识别已开始')
      setListening(true)
      setSpeechError('')
    }
    
    newRecognition.onend = () => {
      console.log('语音识别已结束')
      setListening(false)
    }
    
    newRecognition.onsoundstart = () => {
      console.log('检测到声音')
    }
    
    newRecognition.onsoundend = () => {
      console.log('声音结束')
    }
    
    // 保存识别器实例
    setRecognition(newRecognition)
    
    // 清理函数
    return () => {
      if (newRecognition) {
        newRecognition.abort()
      }
    }
  }, [transcript])

  // 处理Web Speech API语音识别
  const handleSpeechClick = () => {
    if (!recognition) {
      setSpeechError('语音识别初始化失败')
      return
    }
    
    if (listening) {
      // 停止录音
      recognition.stop()
      setListening(false)
      // 当用户手动停止时，也填充结果
      if (transcript) {
        setTravelDescription(transcript)
        setSpeechError('语音识别已停止，结果已填充到输入框')
      }
    } else {
      // 重置之前的识别结果
      setTranscript('')
      setSpeechError('')
      
      // 先请求麦克风权限
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        navigator.mediaDevices.getUserMedia({ audio: true })
          .then(() => {
            console.log('成功获取麦克风权限')
            
            // 尝试启动语音识别
            try {
              recognition.start()
            } catch (error) {
              console.error('启动语音识别失败:', error)
              setSpeechError('启动语音识别失败，请重试')
            }
          })
          .catch((error: Error) => {
            console.error('获取麦克风权限失败:', error)
            // 根据错误类型显示不同的提示
            if (error.name === 'NotAllowedError') {
              setSpeechError('用户拒绝了麦克风权限，请在浏览器设置中允许访问麦克风')
            } else if (error.name === 'NotFoundError') {
              setSpeechError('未找到可用的麦克风设备')
            } else {
              setSpeechError('无法获取麦克风权限，请检查浏览器设置或系统权限')
            }
          })
      } else {
        // 浏览器不支持getUserMedia API，但仍尝试启动语音识别
        console.warn('浏览器不支持getUserMedia API，尝试直接启动语音识别')
        try {
          recognition.start()
        } catch (error) {
          console.error('启动语音识别失败:', error)
          setSpeechError('您的浏览器不支持必要的语音API，请使用最新版Chrome浏览器')
        }
      }
    }
  }
  
  // 注释掉未使用的函数
  /*
  const resetTranscript = () => {
    setTranscript('')
  }
  */

  // 生成行程
  const handleGeneratePlan = async () => {
    if (!user) {
      alert('请先登录')
      navigate('/login')
      return
    }

    // 表单验证
    if (!travelDescription) {
      alert('请提供旅行需求描述')
      return
    }

    setIsGenerating(true)
    
    try {
      // 第一步：从旅行需求中提取预算和天数信息
      console.log('开始提取旅行预算和天数信息');
      const budgetAndDaysInfo = await extractBudgetAndDays(travelDescription);
      console.log('提取到的信息:', budgetAndDaysInfo);
      
      // 更新提取的结构化信息
      const newExtractedInfo = { ...extractedInfo };
      
      // 更新目的地
      if (budgetAndDaysInfo.destination) {
        newExtractedInfo.destination = budgetAndDaysInfo.destination;
      }
      
      // 更新预算
      if (budgetAndDaysInfo.hasBudget && budgetAndDaysInfo.budget) {
        newExtractedInfo.budget = budgetAndDaysInfo.budget.toString();
      }
      
      // 更新人数
      if (budgetAndDaysInfo.peopleCount) {
        newExtractedInfo.peopleCount = budgetAndDaysInfo.peopleCount.toString();
      }
      
      // 更新偏好
      if (budgetAndDaysInfo.preferences && budgetAndDaysInfo.preferences.length > 0) {
        newExtractedInfo.preferences = budgetAndDaysInfo.preferences.join(', ');
      }
      
      // 根据天数计算日期范围（如果没有明确的日期信息）
      if (budgetAndDaysInfo.hasDays && budgetAndDaysInfo.days) {
        const startDate = new Date();
        const endDate = new Date();
        endDate.setDate(startDate.getDate() + budgetAndDaysInfo.days - 1);
        newExtractedInfo.startDate = startDate.toISOString().split('T')[0];
        newExtractedInfo.endDate = endDate.toISOString().split('T')[0];
      }
      
      // 如果没有日期范围，使用默认值
      if (!newExtractedInfo.startDate || !newExtractedInfo.endDate) {
        const startDate = new Date();
        const endDate = new Date();
        endDate.setDate(startDate.getDate() + 6); // 默认7天行程
        newExtractedInfo.startDate = startDate.toISOString().split('T')[0];
        newExtractedInfo.endDate = endDate.toISOString().split('T')[0];
      }
      
      setExtractedInfo(newExtractedInfo);
      
      // 保存提取的预算和天数信息到localStorage，供后续费用管理使用
      localStorage.setItem('lastExtractedTravelInfo', JSON.stringify(budgetAndDaysInfo));
      
      console.log('预算和天数信息已保存，开始生成行程');
      
      // 第二步：使用提取的信息和原始描述生成行程
      const aiGeneratedItinerary = await generateItinerary({
        travelDescription: travelDescription,
        language: 'zh-CN'
      })
      
      // 确保行程中的活动类型符合联合类型定义
        const typedItinerary = aiGeneratedItinerary.map(day => ({
          ...day,
          activities: day.activities.map(activity => ({
            ...activity,
            type: (activity.type || 'other') as 'attraction' | 'restaurant' | 'transport' | 'accommodation' | 'other'
          }))
        }));
        setGeneratedItinerary(typedItinerary)
      alert('行程生成成功！已从您的需求中提取预算和天数信息用于后续费用管理。')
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
      title: title || `${extractedInfo.destination}旅行`,
      destination: extractedInfo.destination,
      startDate: new Date(extractedInfo.startDate),
      endDate: new Date(extractedInfo.endDate),
      budget: parseFloat(extractedInfo.budget) || 0,
      peopleCount: parseInt(extractedInfo.peopleCount) || 1,
      preferences: extractedInfo.preferences.split(',').map(p => p.trim()).filter(Boolean),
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

  return (
    <div className="plan-page">
      <h1 className="page-title">{id ? '编辑行程' : '创建新行程'}</h1>
      
      <div className="plan-form-section">
        <div className="card">
          <h2 className="section-title">旅行需求描述</h2>
          
          <div className="form-group">
            <label htmlFor="title">行程名称</label>
            <input
              type="text"
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例如：东京5日游"
              className="input"
            />
          </div>

          <div className="form-group">
            <label htmlFor="travelDescription">详细描述你的旅行需求 *</label>
            <div className="input-with-speech">
              <textarea
                id="travelDescription"
                value={travelDescription}
                onChange={(e) => setTravelDescription(e.target.value)}
                placeholder="例如：我想去日本东京旅游5天，2个人，预算15000元，喜欢美食和购物。或者：计划下个月去上海玩3天，带孩子一起，想看迪士尼。"
                className="textarea"
                rows={4}
              />
              <button
                onClick={handleSpeechClick}
                className={`speech-button ${listening ? 'listening' : ''}`}
                title={listening ? '点击停止录音' : '点击开始录音'}
                disabled={!('webkitSpeechRecognition' in window)}
              >
                {listening ? '🛑 停止录音' : '🎤 开始录音'}
              </button>
              </div>
              {listening && (
                <div className="listening-indicator">
                  🔴 正在聆听...请清晰描述您的旅行需求
                </div>
              )}
              
              {/* 显示识别结果 */}
              {transcript && (
                <div className="transcript">
                  <span className="transcript-label">识别结果: </span>
                  {transcript}
                </div>
              )}
            
              {/* 显示错误信息 */}
              {speechError && (
                <div className="speech-error">⚠️ {speechError}</div>
              )}
              
              {/* 浏览器支持提示 */}
              {!('webkitSpeechRecognition' in window) && (
                <div className="speech-info">
                  💡 提示：您的浏览器不支持语音识别功能，请直接在文本框中输入您的旅行需求。
                </div>
              )}
              
              {/* 使用说明 */}
              <div className="speech-tips">
                🎯 使用提示：
                <br />• 点击"开始录音"按钮开始语音输入
                <br />• 请在安静环境中，清晰地描述您的旅行需求
                <br />• 描述示例："我想去日本东京旅游5天，2个人，预算15000元"
                <br />• 完成描述后，可以点击"停止录音"按钮结束，或等待系统自动停止
                <br />• 系统会自动将识别结果填入输入框
              </div>
          </div> {/* 闭合form-group */}
          
          <div className="instructionNote">
            <p>提示：请尽可能详细地描述您的旅行需求，包括目的地、日期、人数、预算、偏好等信息。</p>
            <p>系统将直接将您的描述交给AI处理，并为您生成包含住宿、午餐、晚餐等合理安排的行程。</p>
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
                        {(activity.type as 'attraction' | 'restaurant' | 'transport' | 'accommodation' | 'other') === 'attraction' ? '景点' :
                         (activity.type as 'attraction' | 'restaurant' | 'transport' | 'accommodation' | 'other') === 'restaurant' ? '餐厅' :
                         (activity.type as 'attraction' | 'restaurant' | 'transport' | 'accommodation' | 'other') === 'transport' ? '交通' :
                         (activity.type as 'attraction' | 'restaurant' | 'transport' | 'accommodation' | 'other') === 'accommodation' ? '住宿' : '其他'}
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