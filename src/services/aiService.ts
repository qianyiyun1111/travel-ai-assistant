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

// 提取旅行预算和天数信息接口
export interface TravelBudgetAndDays {
  budget: number | null;
  days: number | null;
  destination: string;
  peopleCount?: number | null;
  preferences?: string[];
  hasBudget: boolean;
  hasDays: boolean;
}

// 从旅行需求中提取预算和天数的函数
export const extractBudgetAndDays = async (travelDescription: string): Promise<TravelBudgetAndDays> => {
  // 首先检查是否应该使用模拟数据（只在明确禁用API时才使用模拟数据）
  if (shouldUseMockData()) {
    console.log('使用模拟数据提取预算和天数信息（API调用已禁用）');
    return extractMockBudgetAndDays(travelDescription);
  }
  
  // 检查API密钥是否存在
  const apiKey = getAliyunBailianApiKey();
  if (!apiKey) {
    console.warn('未找到API密钥，使用模拟数据提取预算和天数信息');
    return extractMockBudgetAndDays(travelDescription);
  }

  try {
    console.log('开始使用fetch API调用阿里云百炼API提取预算和天数信息');
    
    // 构建请求体
    const requestBody = {
      model: "qwen-plus",
      messages: [
        {
          role: "system",
          content: "你是一位专业的旅行信息提取助手。请严格按照要求的JSON格式输出，从用户的旅行需求描述中提取预算、天数、目的地、人数和偏好等关键信息。不要添加任何额外的解释文字，只返回JSON格式的数据。"
        },
        {
          role: "user",
          content: `请从以下旅行需求描述中提取关键信息：\n${travelDescription}\n\n重要要求：\n1. 请以严格的JSON格式输出，不要包含任何其他文本\n2. 必须包含以下字段：\n   - budget: 提取的预算金额，如果未明确提到则返回null\n   - days: 提取的旅行天数，如果未明确提到则返回null\n   - destination: 提取的目的地名称\n   - peopleCount: 提取的旅行人数，如果未明确提到则返回null\n   - preferences: 提取的旅行偏好关键词列表\n   - hasBudget: 布尔值，表示是否成功提取到预算信息\n   - hasDays: 布尔值，表示是否成功提取到天数信息\n\n请严格按照以下JSON格式返回，不要包含任何其他文本：\n{\n  \"budget\": 5000,\n  \"days\": 7,\n  \"destination\": \"北京\",\n  \"peopleCount\": 2,\n  \"preferences\": [\"景点\", \"美食\", \"购物\"],\n  \"hasBudget\": true,\n  \"hasDays\": true\n}`
        }
      ],
      temperature: 0.5,
      max_tokens: 1000,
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
      
      // 智能修复不完整的JSON
      let fixedJson = cleanResponseText;
      
      // 尝试修复不完整的JSON字符串
      try {
        // 检查是否以{开头
        if (fixedJson.startsWith('{')) {
          // 计算开闭括号数量
          const openBrackets = (fixedJson.match(/\{/g) || []).length;
          const closeBrackets = (fixedJson.match(/\}/g) || []).length;
          
          // 如果开括号比闭括号多，添加缺少的闭括号
          if (openBrackets > closeBrackets) {
            const missingBrackets = openBrackets - closeBrackets;
            fixedJson += '}'.repeat(missingBrackets);
            console.log(`修复了JSON，添加了${missingBrackets}个闭括号`);
          }
          
          // 检查是否以逗号结尾，如果是则移除
          if (fixedJson.endsWith(',')) {
            fixedJson = fixedJson.slice(0, -1);
            console.log('修复了JSON，移除了末尾的逗号');
          }
        }
        
        // 尝试修复未闭合的字符串
        // 计算引号数量，如果是奇数则添加一个引号
        const quoteCount = (fixedJson.match(/"/g) || []).length;
        if (quoteCount % 2 === 1) {
          fixedJson += '"';
          console.log('修复了JSON，添加了缺失的结束引号');
        }
      } catch (fixError) {
        console.warn('JSON自动修复失败:', fixError);
        // 继续使用原始字符串进行解析
      }
      
      // 解析JSON
      let extractedData = JSON.parse(fixedJson);
      
      // 验证数据类型
      if (typeof extractedData !== 'object' || extractedData === null) {
        console.error('AI返回的数据格式不正确，期望一个对象:', extractedData);
        throw new Error('AI返回的数据格式不正确，期望一个对象');
      }
      
      // 设置默认值
      const result: TravelBudgetAndDays = {
        budget: extractedData.budget || null,
        days: extractedData.days || null,
        destination: extractedData.destination || '',
        peopleCount: extractedData.peopleCount || null,
        preferences: extractedData.preferences || [],
        hasBudget: extractedData.hasBudget !== undefined ? extractedData.hasBudget : (extractedData.budget !== undefined && extractedData.budget !== null),
        hasDays: extractedData.hasDays !== undefined ? extractedData.hasDays : (extractedData.days !== undefined && extractedData.days !== null)
      };
      
      // 如果没有明确提取到预算，尝试从描述中简单提取数字
      if (!result.hasBudget) {
        const budgetMatch = travelDescription.match(/(\d+)\s*元/) || travelDescription.match(/预算\s*(\d+)/);
        if (budgetMatch && budgetMatch[1]) {
          result.budget = parseInt(budgetMatch[1]);
          result.hasBudget = true;
          console.log('从描述中简单提取到预算:', result.budget);
        }
      }
      
      // 如果没有明确提取到天数，尝试从描述中简单提取数字
      if (!result.hasDays) {
        const daysMatch = travelDescription.match(/(\d+)\s*天/) || travelDescription.match(/(\d+)\s*晚/);
        if (daysMatch && daysMatch[1]) {
          result.days = parseInt(daysMatch[1]);
          result.hasDays = true;
          console.log('从描述中简单提取到天数:', result.days);
        }
      }
      
      return result;
    } catch (parseError) {
      console.error('解析API响应失败:', parseError, '响应内容:', responseText.substring(0, 500) + '...');
      
      // 如果是JSON解析错误，尝试使用模拟数据作为回退
      if (parseError instanceof SyntaxError) {
        console.warn('JSON解析失败，使用模拟数据作为回退');
        return extractMockBudgetAndDays(travelDescription);
      }
      
      throw new Error(`解析API响应失败: ${parseError instanceof Error ? parseError.message : String(parseError)}`);
    }
  } catch (error) {
      console.error('提取预算和天数信息失败:', error);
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
      // 如果API调用失败，使用模拟数据作为回退
      console.warn('API调用失败，使用模拟数据作为回退');
      return extractMockBudgetAndDays(travelDescription);
  }
};

// 模拟提取预算和天数信息（当API不可用时使用）
const extractMockBudgetAndDays = (travelDescription: string): TravelBudgetAndDays => {
  // 简单的正则表达式匹配尝试提取关键信息
  let budget = null;
  let days = null;
  let destination = '';
  let peopleCount = null;
  let preferences: string[] = [];
  
  // 尝试提取预算
  const budgetMatch = travelDescription.match(/(\d+)\s*元/) || travelDescription.match(/预算\s*(\d+)/);
  if (budgetMatch && budgetMatch[1]) {
    budget = parseInt(budgetMatch[1]);
  }
  
  // 尝试提取天数
  const daysMatch = travelDescription.match(/(\d+)\s*天/) || travelDescription.match(/(\d+)\s*晚/);
  if (daysMatch && daysMatch[1]) {
    days = parseInt(daysMatch[1]);
  }
  
  // 尝试提取目的地 - 简单匹配常见城市名称
  const cityNames = ['北京', '上海', '广州', '深圳', '杭州', '成都', '重庆', '西安', '南京', '武汉', '苏州', '厦门', '三亚', '青岛', '大连', '天津', '长沙', '郑州', '昆明', '合肥'];
  for (const city of cityNames) {
    if (travelDescription.includes(city)) {
      destination = city;
      break;
    }
  }
  
  // 如果没找到城市，尝试提取"去"后面的地名
  if (!destination) {
    const destMatch = travelDescription.match(/去(\w+)/);
    if (destMatch && destMatch[1]) {
      destination = destMatch[1];
    }
  }
  
  // 尝试提取人数
  const peopleMatch = travelDescription.match(/(\d+)\s*人/) || travelDescription.match(/(\d+)\s*个/);
  if (peopleMatch && peopleMatch[1]) {
    peopleCount = parseInt(peopleMatch[1]);
  }
  
  // 尝试提取偏好
  const preferenceKeywords = ['景点', '美食', '购物', '文化', '历史', '自然', '海滩', '徒步', '登山', '温泉', '博物馆', '主题乐园', '休闲', '放松', '亲子'];
  for (const keyword of preferenceKeywords) {
    if (travelDescription.includes(keyword)) {
      preferences.push(keyword);
    }
  }
  
  return {
    budget,
    days,
    destination,
    peopleCount,
    preferences,
    hasBudget: budget !== null,
    hasDays: days !== null
  };
};

// AI行程生成接口
interface GenerateItineraryParams {
  travelDescription: string;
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
    // 创建临时参数用于模拟数据生成
    const mockParams = {
      destination: '北京',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      days: 7,
      budget: 10000,
      peopleCount: 2,
      preferences: ['景点', '美食'],
      language: params.language
    };
    return generateMockItinerary(mockParams);
  }
  
  // 检查API密钥是否存在
  const apiKey = getAliyunBailianApiKey();
  if (!apiKey) {
    // 创建临时参数用于模拟数据生成
    const mockParams = {
      destination: '北京',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      days: 7,
      budget: 10000,
      peopleCount: 2,
      preferences: ['景点', '美食'],
      language: params.language
    };
    console.warn('未找到API密钥，使用模拟数据');
    return generateMockItinerary(mockParams);
  }

  try {
    console.log('开始使用fetch API调用阿里云百炼API生成行程');
    
    // 构建请求体
    const requestBody = {
      model: "qwen-plus",
      messages: [
        {
          role: "system",
          content: "你是一位专业的旅行规划助手。请根据用户的自然语言描述生成详细、合理、实用的旅行行程。请严格按照要求的JSON格式输出，确保每天都有住宿和餐饮安排，行程合理可行。不要添加任何额外的解释文字，只返回JSON格式的行程数据。"
        },
        {
          role: "user",
          content: `请根据我的旅行需求描述生成一个详细的旅行行程安排：\n${params.travelDescription}\n\n重要要求：\n1. 请以JSON数组格式输出，严格按照指定格式返回\n2. 行程必须包含以下格式：每个元素是一天的行程对象\n3. 每天行程必须包含：day(天数)和activities(当天活动列表)\n4. 每个活动必须包含：id、type(attraction/restaurant/transport/accommodation)、name、description、address、startTime(ISO格式日期时间)、endTime(ISO格式日期时间)、duration(分钟)、price(价格)\n5. 请确保行程的合理性：\n   - 每天必须包含住宿安排(type为accommodation)\n   - 每天必须包含午餐和晚餐安排(type为restaurant)\n   - 活动安排要符合时间逻辑，不要有时间冲突\n   - 行程节奏合理，不要过于紧凑或松散\n   - 根据用户提到的预算合理安排各项活动\n6. 如果用户提供了明确的日期信息，请使用这些日期；如果没有，请从当前日期开始\n7. 请确保生成的行程包含足够的细节，活动安排符合当地实际情况\n\n请严格按照以下JSON格式返回，不要包含任何其他文本：\n[\n  {\n    "day": 1,\n    "activities": [\n      {\n        "id": "activity-1-1",\n        "type": "attraction",\n        "name": "活动名称",\n        "description": "活动描述",\n        "address": "地址",\n        "startTime": "2024-01-01T09:00:00",\n        "endTime": "2024-01-01T12:00:00",\n        "duration": 180,\n        "price": 100\n      },\n      {\n        "id": "activity-1-2",\n        "type": "restaurant",\n        "name": "午餐餐厅",\n        "description": "午餐描述",\n        "address": "地址",\n        "startTime": "2024-01-01T12:30:00",\n        "endTime": "2024-01-01T14:00:00",\n        "duration": 90,\n        "price": 150\n      },\n      {\n        "id": "activity-1-3",\n        "type": "accommodation",\n        "name": "酒店名称",\n        "description": "住宿描述",\n        "address": "地址",\n        "startTime": "2024-01-01T18:00:00",\n        "endTime": "2024-01-02T12:00:00",\n        "duration": 600,\n        "price": 500\n      }\n    ]\n  }\n]`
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
      
      // 智能修复不完整的JSON
      let fixedJson = cleanResponseText;
      
      // 尝试修复不完整的JSON字符串
      try {
        // 检查是否以[开头
        if (fixedJson.startsWith('[')) {
          // 计算开闭括号数量
          const openBrackets = (fixedJson.match(/\[/g) || []).length;
          const closeBrackets = (fixedJson.match(/\]/g) || []).length;
          
          // 如果开括号比闭括号多，添加缺少的闭括号
          if (openBrackets > closeBrackets) {
            const missingBrackets = openBrackets - closeBrackets;
            fixedJson += ']'.repeat(missingBrackets);
            console.log(`修复了JSON，添加了${missingBrackets}个闭括号`);
          }
          
          // 检查是否以逗号结尾，如果是则移除
          if (fixedJson.endsWith(',')) {
            fixedJson = fixedJson.slice(0, -1);
            console.log('修复了JSON，移除了末尾的逗号');
          }
        }
        
        // 尝试修复未闭合的字符串
        // 计算引号数量，如果是奇数则添加一个引号
        const quoteCount = (fixedJson.match(/"/g) || []).length;
        if (quoteCount % 2 === 1) {
          fixedJson += '"';
          console.log('修复了JSON，添加了缺失的结束引号');
        }
      } catch (fixError) {
        console.warn('JSON自动修复失败:', fixError);
        // 继续使用原始字符串进行解析
      }
      
      // 解析JSON
      let itineraryData = JSON.parse(fixedJson);
      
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
      console.error('解析API响应失败:', parseError, '响应内容:', responseText.substring(0, 500) + '...');
      
      // 如果是JSON解析错误，尝试使用模拟数据作为回退
      if (parseError instanceof SyntaxError) {
        console.warn('JSON解析失败，使用模拟数据作为回退');
        const mockParams = {
          destination: '北京',
          startDate: new Date().toISOString().split('T')[0],
          endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          days: 7,
          budget: 10000,
          peopleCount: 2,
          preferences: ['景点', '美食'],
          language: params.language
        };
        return generateMockItinerary(mockParams);
      }
      
      throw new Error(`解析API响应失败: ${parseError instanceof Error ? parseError.message : String(parseError)}`);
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
      // 如果API调用失败，使用模拟数据作为回退
      const mockParams = {
        destination: '北京',
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        days: 7,
        budget: 10000,
        peopleCount: 2,
        preferences: ['景点', '美食'],
        language: params.language
      };
      console.warn('API调用失败，使用模拟数据作为回退');
      return generateMockItinerary(mockParams);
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
      
      // 智能修复不完整的JSON
      let fixedJson = cleanResponseText;
      
      // 尝试修复不完整的JSON字符串
      try {
        // 检查是否以[开头
        if (fixedJson.startsWith('[')) {
          // 计算开闭括号数量
          const openBrackets = (fixedJson.match(/\[/g) || []).length;
          const closeBrackets = (fixedJson.match(/\]/g) || []).length;
          
          // 如果开括号比闭括号多，添加缺少的闭括号
          if (openBrackets > closeBrackets) {
            const missingBrackets = openBrackets - closeBrackets;
            fixedJson += ']'.repeat(missingBrackets);
            console.log(`修复了JSON，添加了${missingBrackets}个闭括号`);
          }
          
          // 检查是否以逗号结尾，如果是则移除
          if (fixedJson.endsWith(',')) {
            fixedJson = fixedJson.slice(0, -1);
            console.log('修复了JSON，移除了末尾的逗号');
          }
        }
        
        // 尝试修复未闭合的字符串
        // 计算引号数量，如果是奇数则添加一个引号
        const quoteCount = (fixedJson.match(/"/g) || []).length;
        if (quoteCount % 2 === 1) {
          fixedJson += '"';
          console.log('修复了JSON，添加了缺失的结束引号');
        }
      } catch (fixError) {
        console.warn('JSON自动修复失败:', fixError);
        // 继续使用原始字符串进行解析
      }
      
      // 解析JSON
      let budgetData = JSON.parse(fixedJson);
      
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
      throw new Error(`解析API响应失败: ${parseError instanceof Error ? parseError.message : String(parseError)}\n响应内容: ${responseText.substring(0, 200)}...`);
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

// 模拟行程参数接口
interface MockItineraryParams {
  destination: string;
  startDate: string;
  endDate: string;
  days: number;
  budget: number;
  peopleCount: number;
  preferences: string[];
  language?: string;
}

// 生成模拟行程数据（当API不可用时使用）
const generateMockItinerary = (params: MockItineraryParams): ItineraryDay[] => {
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
        type: 'transport' as const,
        name: `市区交通`,
        description: `从餐厅到下午景点的交通安排。`,
        address: '',
        startTime: new Date(currentDate.getTime() + 14 * 0 * 60 * 60 * 1000),
        endTime: new Date(currentDate.getTime() + 14 * 30 * 60 * 60 * 1000),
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