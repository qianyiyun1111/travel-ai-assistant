import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { TravelPlan, Expense } from '../types'
import { useAuth } from './AuthContext'

interface TravelPlanContextType {
  plans: TravelPlan[];
  currentPlan: TravelPlan | null;
  expenses: Expense[];
  isLoading: boolean;
  createPlan: (planData: Omit<TravelPlan, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'itinerary'>) => Promise<TravelPlan>;
  updatePlan: (planId: string, planData: Partial<TravelPlan>) => Promise<void>;
  deletePlan: (planId: string) => Promise<void>;
  getPlanById: (planId: string) => Promise<TravelPlan | null>;
  setCurrentPlan: (plan: TravelPlan | null) => void;
  addExpense: (expense: Omit<Expense, 'id'>) => Promise<Expense>;
  updateExpense: (expenseId: string, expenseData: Partial<Expense>) => Promise<void>;
  deleteExpense: (expenseId: string) => Promise<void>;
  getExpensesByPlanId: (planId: string) => Expense[];
}

const TravelPlanContext = createContext<TravelPlanContextType | undefined>(undefined)

export const useTravelPlan = () => {
  const context = useContext(TravelPlanContext)
  if (!context) {
    throw new Error('useTravelPlan必须在TravelPlanProvider内使用')
  }
  return context
}

interface TravelPlanProviderProps {
  children: ReactNode;
}

export const TravelPlanProvider: React.FC<TravelPlanProviderProps> = ({ children }) => {
  const { user } = useAuth()
  const [plans, setPlans] = useState<TravelPlan[]>([])
  const [currentPlan, setCurrentPlan] = useState<TravelPlan | null>(null)
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [isLoading, setIsLoading] = useState(false)

  // 加载用户的旅行计划
  useEffect(() => {
    if (user) {
      loadPlans()
      loadExpenses()
    } else {
      setPlans([])
      setExpenses([])
      setCurrentPlan(null)
    }
  }, [user])

  const loadPlans = () => {
    if (!user) return;
    const storedPlans = localStorage.getItem(`plans_${user.id}`)
    if (storedPlans) {
      try {
        setPlans(JSON.parse(storedPlans))
      } catch (error) {
        console.error('加载计划失败:', error)
      }
    }
  }

  const loadExpenses = () => {
    if (!user) return;
    const storedExpenses = localStorage.getItem(`expenses_${user.id}`)
    if (storedExpenses) {
      try {
        setExpenses(JSON.parse(storedExpenses))
      } catch (error) {
        console.error('加载费用记录失败:', error)
      }
    }
  }

  const savePlans = (newPlans: TravelPlan[]) => {
    if (user) {
      localStorage.setItem(`plans_${user.id}`, JSON.stringify(newPlans))
    }
  }

  const saveExpenses = (newExpenses: Expense[]) => {
    if (user) {
      localStorage.setItem(`expenses_${user.id}`, JSON.stringify(newExpenses))
    }
  }

  const createPlan = async (planData: Omit<TravelPlan, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'itinerary'>) => {
    if (!user) throw new Error('用户未登录')
    
    setIsLoading(true)
    try {
      // 模拟API延迟
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      const newPlan: TravelPlan = {
        ...planData,
        id: Date.now().toString(),
        userId: user.id,
        itinerary: [],
        createdAt: new Date(),
        updatedAt: new Date()
      }
      
      const updatedPlans = [...plans, newPlan]
      setPlans(updatedPlans)
      savePlans(updatedPlans)
      
      return newPlan
    } catch (error) {
      console.error('创建计划失败:', error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const updatePlan = async (planId: string, planData: Partial<TravelPlan>) => {
    setIsLoading(true)
    try {
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      const updatedPlans = plans.map(plan =>
        plan.id === planId
          ? {
              ...plan,
              ...planData,
              updatedAt: new Date()
            }
          : plan
      )
      
      setPlans(updatedPlans)
      savePlans(updatedPlans)
      
      if (currentPlan?.id === planId) {
        setCurrentPlan(updatedPlans.find(p => p.id === planId) || null)
      }
    } catch (error) {
      console.error('更新计划失败:', error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const deletePlan = async (planId: string) => {
    setIsLoading(true)
    try {
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      const updatedPlans = plans.filter(plan => plan.id !== planId)
      setPlans(updatedPlans)
      savePlans(updatedPlans)
      
      if (currentPlan?.id === planId) {
        setCurrentPlan(null)
      }
      
      // 同时删除相关的费用记录
      const updatedExpenses = expenses.filter(expense => expense.planId !== planId)
      setExpenses(updatedExpenses)
      saveExpenses(updatedExpenses)
    } catch (error) {
      console.error('删除计划失败:', error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const getPlanById = async (planId: string) => {
    const plan = plans.find(p => p.id === planId)
    return plan || null
  }

  const addExpense = async (expenseData: Omit<Expense, 'id'>) => {
    setIsLoading(true)
    try {
      await new Promise(resolve => setTimeout(resolve, 500))
      
      const newExpense: Expense = {
        ...expenseData,
        id: Date.now().toString()
      }
      
      const updatedExpenses = [...expenses, newExpense]
      setExpenses(updatedExpenses)
      saveExpenses(updatedExpenses)
      
      return newExpense
    } catch (error) {
      console.error('添加费用记录失败:', error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const updateExpense = async (expenseId: string, expenseData: Partial<Expense>) => {
    setIsLoading(true)
    try {
      await new Promise(resolve => setTimeout(resolve, 500))
      
      const updatedExpenses = expenses.map(expense =>
        expense.id === expenseId ? { ...expense, ...expenseData } : expense
      )
      
      setExpenses(updatedExpenses)
      saveExpenses(updatedExpenses)
    } catch (error) {
      console.error('更新费用记录失败:', error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const deleteExpense = async (expenseId: string) => {
    setIsLoading(true)
    try {
      await new Promise(resolve => setTimeout(resolve, 500))
      
      const updatedExpenses = expenses.filter(expense => expense.id !== expenseId)
      setExpenses(updatedExpenses)
      saveExpenses(updatedExpenses)
    } catch (error) {
      console.error('删除费用记录失败:', error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const getExpensesByPlanId = (planId: string) => {
    return expenses.filter(expense => expense.planId === planId)
  }

  return (
    <TravelPlanContext.Provider
      value={{
        plans,
        currentPlan,
        expenses,
        isLoading,
        createPlan,
        updatePlan,
        deletePlan,
        getPlanById,
        setCurrentPlan,
        addExpense,
        updateExpense,
        deleteExpense,
        getExpensesByPlanId
      }}
    >
      {children}
    </TravelPlanContext.Provider>
  )
}