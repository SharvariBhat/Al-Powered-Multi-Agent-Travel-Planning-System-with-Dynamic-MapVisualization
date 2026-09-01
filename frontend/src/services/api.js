import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  timeout: 60000,
});

// Automatically unwrap response.data
api.interceptors.response.use(
  (res) => res.data,

  (err) => {
    const msg =
      err.response?.data?.detail ||
      err.message ||
      'Something went wrong';

    console.error('API Error:', msg);

    return Promise.reject(new Error(msg));
  }
);

export default api;