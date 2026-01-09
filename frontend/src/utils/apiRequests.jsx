import axios from 'axios';
import { getApiUrl } from '../config/api';

/**
 * Formats Laravel validation errors to a consistent format
 * @param {Object} errors - Laravel validation errors object
 * @returns {Object} - Formatted errors object with single string values
 */
const formatValidationErrors = (errors) => {
  const formatted = {};
  
  if (!errors) return formatted;
  
  Object.entries(errors).forEach(([field, messages]) => {
    formatted[field] = Array.isArray(messages) ? messages[0] : messages;
  });
  
  return formatted;
};

/**
 * Handles API requests with consistent error handling
 * @param {string} endpoint - API endpoint to call
 * @param {object} data - Data to submit
 * @param {string} method - HTTP method (default: 'post')
 * @param {object} config - Optional axios config (e.g., headers)
 * @returns {Promise}
 */
const apiRequest = async (endpoint, data = {}, method = 'post', config = {}) => {
  try {
    let response;
    const cfg = { ...config };
    
    // Add authentication token if available
    const token = localStorage.getItem('token');
    if (token) {
      cfg.headers = {
        ...cfg.headers,
        Authorization: `Bearer ${token}`
      };
    }
    
    // If endpoint doesn't start with http, prepend the backend URL
    const fullUrl = endpoint.startsWith('http') ? endpoint : getApiUrl(endpoint);
    
    switch (method.toLowerCase()) {
      case 'get':
        response = await axios.get(fullUrl, { params: data, ...cfg });
        break;
      case 'put':
        response = await axios.put(fullUrl, data, cfg);
        break;
      case 'patch':
        response = await axios.patch(fullUrl, data, cfg);
        break;
      case 'delete':
        response = await axios.delete(fullUrl, { data, ...cfg });
        break;
      case 'post':
      default:
        response = await axios.post(fullUrl, data, cfg);
        break;
    }
    
    return response.data;
  } catch (err) {
    const status = err.response?.status;
    const respData = err.response?.data;
    if (status === 422) {
      throw {
        type: 'validation',
        errors: formatValidationErrors(respData?.errors),
        message: respData?.message || 'Validation failed',
        status,
        data: respData,
      };
    }
    if (status === 401) {
      throw { type: 'auth', message: respData?.message || 'Unauthorized', status, data: respData };
    }
    if (status === 400) {
      throw { type: 'badRequest', message: respData?.message || 'Bad request', status, data: respData };
    }
    if (status === 404) {
      throw { type: 'notFound', message: respData?.message || 'Resource not found', status, data: respData };
    }
    // Other statuses (e.g., 403, 500, etc.)
    throw { type: 'general', message: respData?.message || 'Something went wrong', status, data: respData };
  }
};

/**
 * Session storage utility for managing local storage
 */
const storage = {
  get: (key) => localStorage.getItem(key),
  set: (key, value) => localStorage.setItem(key, value),
  remove: (key) => localStorage.removeItem(key),
  clear: () => localStorage.clear(),
  has: (key) => !!localStorage.getItem(key),
  setObject: (key, obj) => {
    try { localStorage.setItem(key, JSON.stringify(obj)); } catch (e) { console.error('Error storing object in localStorage:', e); }
  },
  getObject: (key) => {
    try { const item = localStorage.getItem(key); return item ? JSON.parse(item) : null; } catch (e) { console.error('Error retrieving object from localStorage:', e); return null; }
  }
};

export { apiRequest, storage }; 