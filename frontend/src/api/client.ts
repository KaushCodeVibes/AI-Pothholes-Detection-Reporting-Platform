import axios, { AxiosError } from 'axios';

// Default to http://localhost:8000 if VITE_API_BASE_URL is not set
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor for consistent error extraction
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string; detail?: string | Array<{ msg: string }>; error_code?: string }>) => {
    let errorMessage = 'An unexpected network error occurred.';

    if (error.response) {
      const data = error.response.data;
      if (data) {
        if (typeof data.detail === 'string') {
          errorMessage = data.detail;
        } else if (Array.isArray(data.detail) && data.detail.length > 0) {
          errorMessage = data.detail.map((d) => d.msg).join(', ');
        } else if (data.message) {
          errorMessage = data.message;
        }
      }
      console.warn(`[API ${error.response.status}] ${errorMessage}`);
    } else if (error.request) {
      errorMessage = 'Unable to connect to the backend server. Please verify the FastAPI service is running on ' + API_BASE_URL;
      console.error('[API Network Error]', error.message);
    }

    return Promise.reject(new Error(errorMessage));
  }
);

export default apiClient;
