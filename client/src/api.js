import axios from 'axios';

const configuredApiURL=import.meta.env.VITE_API_URL?.trim().replace(/\/+$/,'');
const apiBaseURL=configuredApiURL
  ? `${configuredApiURL}${configuredApiURL.toLowerCase().endsWith('/api')?'':'/api'}`
  : import.meta.env.DEV?'http://localhost:5000/api':'/api';

const api=axios.create({
  baseURL:apiBaseURL
});
api.interceptors.request.use(config=>{
  const token=localStorage.getItem('token');
  if(token)config.headers.Authorization=`Bearer ${token}`;
  return config;
});

export default api;