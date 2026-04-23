import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000',
  withCredentials: true, // Critical for CSRF demonstration
});

export const login = async (username, password) => {
  const response = await api.post('/api/login', { username, password });
  return response.data;
};

export const getMessages = async () => {
  const response = await api.get('/api/messages');
  return response.data;
};

export const postMessage = async (user, text) => {
  const response = await api.post('/api/messages', { user, text });
  return response.data;
};

export const getUserData = async (username) => {
  const response = await api.get(`/api/user/${username}`);
  return response.data;
};

export const updateProfile = async (email) => {
  const response = await api.post('/api/update-profile', { email });
  return response.data;
};

export const transferFunds = async (amount, to) => {
  const response = await api.post('/api/transfer', { amount, to });
  return response.data;
};
