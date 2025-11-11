// 全局配置 - 设置为true可以完全禁用API调用，始终使用模拟数据
const ALWAYS_USE_MOCK_DATA = false; // 设置为false，允许尝试使用真实API调用

// 阿里云百炼API兼容模式基础URL
const API_BASE_URL = 'https://dashscope.aliyuncs.com/compatible-mode/v1';

// 获取阿里云百炼API密钥
export const getAliyunBailianApiKey = (): string => {
  try {
    const apiSettings = localStorage.getItem('apiSettings');
    if (apiSettings) {
      const settings = JSON.parse(apiSettings);
      return settings.aliyunBailianApiKey || '';
    }
  } catch (error) {
    console.error('获取API密钥失败:', error);
  }
  return '';
};

// 使用fetch API调用阿里云百炼API的函数
const callBailianAPI = async (apiKey: string, endpoint: string, requestBody: any) => {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'X-DashScope-SDK': 'javascript/1.0.0',
      },
      body: JSON.stringify(requestBody),
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = `HTTP错误: ${response.status} ${response.statusText}`;
      try {
        const errorData = JSON.parse(errorText);
        errorMessage = errorData.error?.message || errorMessage;
      } catch {
        // 保留原始错误信息
      }
      throw new Error(errorMessage);
    }
    
    return await response.json();
  } catch (error) {
    console.error('API调用失败:', error);
    throw error;
  }
};

// 检查是否应该使用模拟数据
const shouldUseMockData = (): boolean => {
  // 只在强制使用模拟数据时返回true
  return ALWAYS_USE_MOCK_DATA;
};

// AI行程生成接口
interface GenerateItineraryParams {
  destination: string;
  startDate: string;
  endDate: string;
  days: number;
  budget: number;
  peopleCount: number;
  preferences: string[];
  language?: string;
}

// 行程活动接口
interface Activity {
  id: string;
  type: string;
  name: string;
  description: string;
  address: string;
  coordinates?: [number, number];
  startTime: Date;
  endTime: Date;
  duration: number;
  price: number;
  rating?: number;
  imageUrl?: string;
}

// 行程天接口
interface ItineraryDay {
  day: number;
  activities: Activity[];
}

// AI行程生成函数
export const generateItinerary = async (params: GenerateItineraryParams): Promise<ItineraryDay[]> => {
  // 首先检查是否应该使用模拟数据（只在明确禁用API时才使用模拟数据）
  if (shouldUseMockData()) {
    console.log('使用模拟数据生成行程（API调用已禁用）');
    return generateMockItinerary(params);
  }
  
  // 检查API密钥是否存在
  const apiKey = getAliyunBailianApiKey();
  if (!apiKey) {
    throw new Error('API密钥未设置，无法调用大模型');
  }

  try {
    console.log('开始使用fetch API调用阿里云百炼API生成行程');
    
    // 构建请求体
    const requestBody = {
      model: "qwen-plus",
      messages: [
        {
          role: "system",
          content: "你是一位专业的旅行规划助手。请根据用户提供的信息生成详细的旅行行程安排。请返回JSON格式的数据，确保严格按照格式要求输出，不要包含额外的解释文字。"
        },
        {
          role: "user",
          content: `请为我规划${params.destination}的旅行行程。\n\n` +
                    `日期：${params.startDate} 到 ${params.endDate}\n` +
                    `天数：${params.days}天\n` +
                    `旅行人数：${params.peopleCount}人\n` +
                    `预算：${params.budget}元\n` +
                    `偏好：${params.preferences.join('、')}\n\n` +
                    `请按照每天的行程安排，包含详细的活动、时间、地点、费用等信息。\n\n` +
                    `请严格按照以下JSON格式返回，不要包含任何其他文本：\n` +
                    `[\n  {\n    "day": 1,\n    "activities": [\n      {\n        "id": "activity-1-1",\n        "type": "attraction",\n        "name": "活动名称",\n        "description": "活动描述",\n        "address": "地址",\n        "startTime": "2024-01-01T09:00:00",\n        "endTime": "2024-01-01T12:00:00",\n        "duration": 180,\n        "price": 100\n      }\n    ]\n  }\n]`
        }
      ],
      temperature: 0.5,
      max_tokens: 4000,
      top_p: 0.9,
      presence_penalty: 0.0,
      frequency_penalty: 0.0,
      stream: false
    };
    
    // 使用fetch API调用阿里云百炼API
    const completion = await callBailianAPI(apiKey, '/chat/completions', requestBody);

    console.log('阿里云百炼API调用完成，处理响应');
    
    // 检查响应
    if (!completion || !completion.choices || completion.choices.length === 0) {
      console.error('API响应格式不正确，缺少必要字段');
      throw new Error('API响应格式不正确，缺少必要字段');
    }
    
    const responseText = completion.choices[0].message.content;
    if (!responseText) {
      throw new Error('API响应内容为空');
    }
    
    console.log('获取到API响应内容长度:', responseText.length, '字符');
    
    try {
      // 尝试提取纯JSON（移除可能的markdown格式）
      const pureJsonMatch = responseText.match(/^```json\n([\s\S]*)\n```$/);
      const cleanResponseText = pureJsonMatch ? pureJsonMatch[1] : responseText.trim();
      
      // 解析JSON
      let itineraryData = JSON.parse(cleanResponseText);
      
      // 确保返回数据格式正确
      if (!Array.isArray(itineraryData)) {
        console.error('AI返回的数据格式不正确，期望一个数组:', itineraryData);
        throw new Error('AI返回的数据格式不正确，期望一个数组');
      }
      
      // 转换时间格式并验证必要字段
      return itineraryData.map((dayData: any) => {
        if (!dayData || typeof dayData.day !== 'number' || !Array.isArray(dayData.activities)) {
          throw new Error('行程数据格式错误，缺少必要字段');
        }
        
        return {
          day: dayData.day,
          activities: dayData.activities.map((activity: any) => ({
            ...activity,
            // 安全转换时间
            startTime: activity.startTime ? new Date(activity.startTime) : new Date(),
            endTime: activity.endTime ? new Date(activity.endTime) : new Date()
          }))
        };
      });
    } catch (parseError) {
      console.error('解析API响应失败:', parseError, '响应内容:', responseText);
      throw new Error(`解析API响应失败: ${parseError.message}\n响应内容: ${responseText.substring(0, 200)}...`);
    }
  } catch (error) {
    console.error('生成行程失败:', error);
    // 增强错误信息，提供更多上下文
    if (error instanceof Error) {
      if (error.message.includes('Network Error') || error.message.includes('Failed to fetch')) {
        throw new Error(`网络连接失败: 无法连接到阿里云百炼API。请检查网络连接和API端点是否正确。`);
      } else if (error.message.includes('timeout')) {
        throw new Error(`请求超时: 阿里云百炼API响应超时。请稍后重试或检查API密钥是否有效。`);
      } else if (error.message.includes('401')) {
        throw new Error(`认证失败: API密钥无效或已过期。请检查API密钥设置。`);
      }
    }
    throw error;
  }
};

// AI预算分析接口
interface AnalyzeBudgetParams {
  destination: string;
  days: number;
  budget: number;
  peopleCount: number;
  expenses: Array<{ category: string; amount: number; description: string; date: string }>;
}

// 预算分析结果接口
export interface BudgetAnalysis {
  totalBudget: number;
  totalSpent: number;
  remaining: number;
  spendingByCategory: { category: string; amount: number; percentage: number }[];
  recommendations: string[];
  savingsTips: string[];
  warningFlags: string[];
  dailySpendingTrend?: { date: string; amount: number }[];
  budgetHealthScore?: number;
  expenseEfficiency?: string;
}

// AI预算分析函数
export const analyzeBudget = async (params: AnalyzeBudgetParams): Promise<BudgetAnalysis> => {
  // 首先检查是否应该使用模拟数据（只在明确禁用API时才使用模拟数据）
  if (shouldUseMockData()) {
    console.log('使用模拟数据进行预算分析（API调用已禁用）');
    return generateMockBudgetAnalysis(params);
  }
  
  // 检查API密钥是否存在
  const apiKey = getAliyunBailianApiKey();
  if (!apiKey) {
    throw new Error('API密钥未设置，无法调用大模型');
  }

  try {
    console.log('开始使用fetch API调用阿里云百炼API进行预算分析');
    
    // 构建请求体
    const requestBody = {
      model: "qwen-plus",
      messages: [
        {
          role: "system",
          content: "你是一位专业的旅行预算分析助手。请根据用户提供的旅行信息和费用明细，提供详细的预算分析。请返回严格的JSON格式数据，不要包含额外的解释文字。"
        },
        {
          role: "user",
          content: `请分析我在${params.destination}旅行${params.days}天的预算情况。\n\n` +
                    `旅行人数：${params.peopleCount}人\n` +
                    `总预算：${params.budget}元\n` +
                    `已产生的费用明细：\n${params.expenses.map(e => `${e.date}: ${e.category} - ${e.description} - ${e.amount}元`).join('\n')}\n\n` +
                    `请提供详细的预算分析，包括各类别支出占比、剩余预算、改进建议、省钱技巧和需要注意的问题。\n\n` +
                    `请严格按照以下JSON格式返回，不要包含任何其他文本：\n` +
                    `{\n  "totalBudget": 5000,\n  "totalSpent": 3000,\n  "remaining": 2000,\n  "spendingByCategory": [\n    {"category": "交通", "amount": 1000, "percentage": 33.33},\n    {"category": "餐饮", "amount": 1200, "percentage": 40.0}\n  ],\n  "recommendations": ["建议预留紧急资金"],\n  "savingsTips": ["使用公共交通"],\n  "warningFlags": []\n}`
        }
      ],
      temperature: 0.5,
      max_tokens: 4000,
      top_p: 0.9,
      presence_penalty: 0.0,
      frequency_penalty: 0.0,
      stream: false
    };
    
    // 使用fetch API调用阿里云百炼API
    const completion = await callBailianAPI(apiKey, '/chat/completions', requestBody);

    console.log('阿里云百炼API调用完成，处理响应');
    
    // 检查响应
    if (!completion || !completion.choices || completion.choices.length === 0) {
      console.error('API响应格式不正确，缺少必要字段');
      throw new Error('API响应格式不正确，缺少必要字段');
    }
    
    const responseText = completion.choices[0].message.content;
    if (!responseText) {
      throw new Error('API响应内容为空');
    }
    
    console.log('获取到API响应内容长度:', responseText.length, '字符');
    
    try {
      // 尝试提取纯JSON（移除可能的markdown格式）
      const pureJsonMatch = responseText.match(/^```json\n([\s\S]*)\n```$/);
      const cleanResponseText = pureJsonMatch ? pureJsonMatch[1] : responseText.trim();
      
      // 解析JSON
      let budgetData = JSON.parse(cleanResponseText);
      
      // 验证数据类型
      if (typeof budgetData !== 'object' || budgetData === null) {
        console.error('AI返回的数据格式不正确，期望一个对象:', budgetData);
        throw new Error('AI返回的数据格式不正确，期望一个对象');
      }
      
      // 验证必要字段
      if (typeof budgetData.totalBudget !== 'number' || 
          typeof budgetData.totalSpent !== 'number' || 
          typeof budgetData.remaining !== 'number') {
        console.error('预算分析数据缺少必要字段:', budgetData);
        throw new Error('预算分析数据缺少必要字段');
      }
      
      return budgetData as BudgetAnalysis;
    } catch (parseError) {
      console.error('解析API响应失败:', parseError, '响应内容:', responseText);
      throw new Error(`解析API响应失败: ${parseError.message}\n响应内容: ${responseText.substring(0, 200)}...`);
    }
  } catch (error) {
    console.error('预算分析失败:', error);
    // 增强错误信息，提供更多上下文
    if (error instanceof Error) {
      if (error.message.includes('Network Error') || error.message.includes('Failed to fetch')) {
        throw new Error(`网络连接失败: 无法连接到阿里云百炼API。请检查网络连接和API端点是否正确。`);
      } else if (error.message.includes('timeout')) {
        throw new Error(`请求超时: 阿里云百炼API响应超时。请稍后重试或检查API密钥是否有效。`);
      } else if (error.message.includes('401')) {
        throw new Error(`认证失败: API密钥无效或已过期。请检查API密钥设置。`);
      }
    }
    throw error;
  }
};

// 生成模拟行程数据（当API不可用时使用）
const generateMockItinerary = (params: GenerateItineraryParams): ItineraryDay[] => {
  const itinerary: ItineraryDay[] = [];
  const startDate = new Date(params.startDate);
  
  for (let day = 1; day <= params.days; day++) {
    const currentDate = new Date(startDate);
    currentDate.setDate(startDate.getDate() + day - 1);
    
    const activities: Activity[] = [
      {
        id: `activity-${day}-1`,
        type: 'attraction',
        name: `${params.destination}热门景点 ${day}`,
        description: `这是${params.destination}的著名景点，游客必去的地方。`,
        address: `${params.destination}市中心`,
        coordinates: [116.404, 39.915],
        startTime: new Date(currentDate.getTime() + 9 * 60 * 60 * 1000),
        endTime: new Date(currentDate.getTime() + 12 * 60 * 60 * 1000),
        duration: 180,
        price: 100 + day * 50,
        rating: 4.5,
        imageUrl: `https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&q=80`
      },
      {
        id: `activity-${day}-2`,
        type: 'restaurant',
        name: `${params.destination}特色餐厅 ${day}`,
        description: `当地知名餐厅，提供正宗的地方美食。`,
        address: `${params.destination}美食街`,
        coordinates: [116.414, 39.925],
        startTime: new Date(currentDate.getTime() + 12 * 30 * 60 * 1000),
        endTime: new Date(currentDate.getTime() + 14 * 0 * 60 * 60 * 1000),
        duration: 90,
        price: 200 + day * 30
      },
      {
        id: `activity-${day}-3`,
        type: 'transport',
        name: `市区交通`,
        description: `从餐厅到下午景点的交通安排。`,
        address: '',
        duration: 30,
        price: 50
      },
      {
        id: `activity-${day}-4`,
        type: 'attraction',
        name: `${params.destination}文化体验 ${day}`,
        description: `了解${params.destination}的文化历史，体验当地传统。`,
        address: `${params.destination}文化区`,
        coordinates: [116.424, 39.935],
        startTime: new Date(currentDate.getTime() + 14 * 30 * 60 * 1000),
        endTime: new Date(currentDate.getTime() + 17 * 0 * 60 * 60 * 1000),
        duration: 150,
        price: 80 + day * 20
      }
    ];
    
    // 根据偏好调整活动
    if (params.preferences.includes('购物')) {
      activities.push({
        id: `activity-${day}-5`,
        type: 'shopping',
        name: `${params.destination}购物区`,
        description: `在当地购物中心和特色商店购物。`,
        address: `${params.destination}商业区`,
        coordinates: [116.434, 39.945],
        startTime: new Date(currentDate.getTime() + 17 * 30 * 60 * 1000),
        endTime: new Date(currentDate.getTime() + 19 * 30 * 60 * 1000),
        duration: 120,
        price: 300
      });
    }
    
    itinerary.push({ day, activities });
  }
  
  return itinerary;
};

// 生成模拟预算分析数据（当API不可用时使用）
const generateMockBudgetAnalysis = (params: AnalyzeBudgetParams): BudgetAnalysis => {
  const totalSpent = params.expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const remaining = params.budget - totalSpent;
  const budgetUsageRate = (totalSpent / params.budget) * 100;
  
  // 计算按类别支出统计
  const categoryTotals: Record<string, number> = {};
  params.expenses.forEach(expense => {
    categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + expense.amount;
  });
  
  const spendingByCategory = Object.entries(categoryTotals)
    .map(([category, amount]) => ({
      category,
      amount,
      percentage: totalSpent > 0 ? parseFloat(((amount / totalSpent) * 100).toFixed(2)) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  // 计算每日支出趋势
  const dailyTotals: Record<string, number> = {};
  params.expenses.forEach(expense => {
    const dateStr = expense.date;
    dailyTotals[dateStr] = (dailyTotals[dateStr] || 0) + expense.amount;
  });
  
  const dailySpendingTrend = Object.entries(dailyTotals)
    .map(([date, amount]) => ({ date, amount }))
    .sort((a, b) => a.date.localeCompare(b.date));

  // 计算预算健康评分
  let budgetHealthScore = 100;
  if (budgetUsageRate > 100) {
    budgetHealthScore = Math.max(0, 100 - (budgetUsageRate - 100));
  } else if (budgetUsageRate > 80) {
    budgetHealthScore = 80 - (budgetUsageRate - 80);
  }

  // 支出效率评估
  let expenseEfficiency = '良好';
  if (budgetUsageRate > 100) {
    expenseEfficiency = '超支';
  } else if (budgetUsageRate > 80) {
    expenseEfficiency = '紧张';
  } else if (budgetUsageRate < 20) {
    expenseEfficiency = '充裕';
  }

  // 生成警告标志
  const warningFlags: string[] = [];
  if (remaining < 0) {
    warningFlags.push(`预算已超支 ${Math.abs(remaining).toFixed(2)} 元`);
  } else if (remaining < params.budget * 0.1) {
    warningFlags.push('预算余额不足10%，请注意控制支出');
  }
  
  // 检查各类别支出是否合理
  const foodPercentage = spendingByCategory.find(c => c.category === '餐饮')?.percentage || 0;
  const shoppingPercentage = spendingByCategory.find(c => c.category === '购物')?.percentage || 0;
  
  if (foodPercentage > 50) {
    warningFlags.push('餐饮支出占比过高，建议适当控制');
  }
  if (shoppingPercentage > 40) {
    warningFlags.push('购物支出占比较高，建议理性消费');
  }

  return {
    totalBudget: params.budget,
    totalSpent,
    remaining,
    spendingByCategory,
    recommendations: [
      '建议预留部分预算用于紧急情况',
      `根据${params.destination}的消费水平，当前预算分配${expenseEfficiency}`,
      '可以考虑提前预订餐厅和景点门票以获得更好的价格',
      '建议每天结束时记录当天支出，及时调整预算计划',
    ],
    savingsTips: [
      '使用公共交通代替出租车可以节省交通费用',
      '在当地市场购买食物比在旅游区餐厅更经济',
      '关注当地优惠活动和折扣信息',
      '可以考虑选择含早餐的住宿，节省部分餐饮支出',
    ],
    warningFlags,
    dailySpendingTrend,
    budgetHealthScore,
    expenseEfficiency,
  };
};
