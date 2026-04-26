import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

// 创建认证上下文
const AuthContext = createContext();

// 认证提供者组件
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  // 初始化时检查token
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      // 验证token有效性
      verifyToken(token);
    } else {
      setLoading(false);
    }
  }, []);

  // 验证token
  const verifyToken = async (token) => {
    try {
      const response = await api.get('/auth/me');
      setUser(response.data.user);
      setIsAuthenticated(true);
    } catch (error) {
      console.error('Token验证失败:', error);
      localStorage.removeItem('token');
      setUser(null);
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  };

  // 登录
  const login = async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      const { token, user } = response.data;
      
      // 保存token到本地存储
      localStorage.setItem('token', token);
      
      // 更新状态
      setUser(user);
      setIsAuthenticated(true);
      
      return { success: true, message: response.data.message };
    } catch (error) {
      return { 
        success: false, 
        message: error.response?.data?.message || '登录失败，请稍后重试' 
      };
    }
  };

  // 注册
  const register = async (username, email, password) => {
    try {
      const response = await api.post('/auth/register', { username, email, password });
      const { token, user } = response.data;
      
      // 保存token到本地存储
      localStorage.setItem('token', token);
      
      // 更新状态
      setUser(user);
      setIsAuthenticated(true);
      
      return { success: true, message: response.data.message };
    } catch (error) {
      return { 
        success: false, 
        message: error.response?.data?.message || '注册失败，请稍后重试' 
      };
    }
  };

  // 登出
  const logout = () => {
    // 移除token
    localStorage.removeItem('token');
    
    // 更新状态
    setUser(null);
    setIsAuthenticated(false);
  };

  // 上下文值
  const value = {
    user,
    isAuthenticated,
    loading,
    login,
    register,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// 自定义Hook，方便使用认证上下文
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};