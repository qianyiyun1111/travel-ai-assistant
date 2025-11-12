// 用户类型
export interface User {
  id: string;
  email: string;
  name?: string;
  createdAt: Date;
}

// 旅行计划类型
export interface TravelPlan {
  id: string;
  userId: string;
  title: string;
  destination: string;
  startDate: Date;
  endDate: Date;
  budget: number;
  peopleCount: number;
  preferences: string[];
  description?: string;
  itinerary: ItineraryDay[];
  createdAt: Date;
  updatedAt: Date;
}

// 每日行程类型
export interface ItineraryDay {
  day: number;
  activities: Activity[];
}

// 活动类型
export interface Activity {
  id: string;
  type: 'attraction' | 'restaurant' | 'transport' | 'accommodation' | 'other';
  name: string;
  description?: string;
  address?: string;
  coordinates?: [number, number]; // [longitude, latitude]
  startTime?: Date;
  endTime?: Date;
  duration?: number; // 分钟
  price?: number;
  rating?: number;
  imageUrl?: string;
}

// 费用记录类型
export interface Expense {
  id: string;
  planId: string;
  date: Date;
  category: string;
  amount: number;
  description: string;
  receiptUrl?: string;
}

// API配置类型
export interface ApiConfig {
  openaiApiKey?: string;
  amapKey?: string;
}

// 语音识别结果类型
export interface SpeechRecognitionResult {
  text: string;
  confidence: number;
}

// 错误响应类型
export interface ErrorResponse {
  code: string;
  message: string;
}

interface User {
  id: string;
  name?: string;
  email: string;
  createdAt?: Date;
  updatedAt?: Date;
}

interface ApiKeys {
  aliyunBailianApiKey?: string;
  mapApiKey?: string;
}