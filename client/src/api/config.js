import axios from 'axios'
import {
  ApiError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ServerError
} from '../exceptions/ApiExceptions'

const API = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  withCredentials: true, 
})

API.interceptors.request.use((config) => {
  
  let token = sessionStorage.getItem('token') || 
              localStorage.getItem('token') ||
              sessionStorage.getItem('auth_token') ||
              localStorage.getItem('auth_token')
  
  if (token) {
    
    if (!token.startsWith('Bearer ')) {
      config.headers.Authorization = `Bearer ${token}`
    } else {
      config.headers.Authorization = token
    }
    console.debug(`[API] Authorization header set (${token.substring(0, 20)}...)`)
  } else {
    console.warn(`[API] No token found in storage for ${config.method.toUpperCase()} ${config.url}`)
  }
  return config
})

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

API.interceptors.response.use(
  (response) => {
    if (response.data && typeof response.data === 'object' && 'success' in response.data) {
      if (response.data.success) {
        response.data = response.data.data;
      }
    }
    return response;
  },
  async (error) => {
    if (!error.response) {
      throw new ApiError('Network error or server is down', 0);
    }

    const { status, data, config } = error.response;
    const message = data?.message || 'An unexpected error occurred';
    const originalRequest = config;

if (
      status === 401 && 
      !originalRequest._retry && 
      !originalRequest.url.includes('/auth/login') && 
      !originalRequest.url.includes('/auth/refresh')
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return API(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshUrl = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api') + '/auth/refresh';
        const res = await axios.post(refreshUrl, {}, { withCredentials: true });

const newToken = res.data?.data?.token || res.data?.token;

        if (newToken) {
          sessionStorage.setItem('token', newToken);
          localStorage.setItem('token', newToken);
          sessionStorage.setItem('auth_token', newToken);
          localStorage.setItem('auth_token', newToken);

          API.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
          originalRequest.headers.Authorization = `Bearer ${newToken}`;

          processQueue(null, newToken);
          return API(originalRequest);
        }
      } catch (refreshErr) {
        processQueue(refreshErr, null);

sessionStorage.removeItem('token');
        localStorage.removeItem('token');
        sessionStorage.removeItem('auth_token');
        localStorage.removeItem('auth_token');
        sessionStorage.removeItem('user');

window.location.href = '/login';
        throw new UnauthorizedError('Session expired. Please log in again.');
      } finally {
        isRefreshing = false;
      }
    }

    switch (status) {
      case 400:
        throw new ValidationError(message, data);
      case 401:
        throw new UnauthorizedError(message);
      case 403:
        throw new ForbiddenError(message);
      case 404:
        throw new NotFoundError(message);
      case 500:
        throw new ServerError(message);
      default:
        throw new ApiError(message, status, data);
    }
  }
);

export default API