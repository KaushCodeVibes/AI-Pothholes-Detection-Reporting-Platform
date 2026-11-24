import axios, { AxiosError } from 'axios';

// Default to same-origin (empty string) so Vite proxy handles requests seamlessly,
// or fallback to environment variable if explicitly configured.
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

export const apiClient = axios.create({
  baseURL: API_BASE_URL || undefined,
  timeout: 60000,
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
    } else if (error.code === 'ECONNABORTED') {
      errorMessage = 'Backend request timed out. The operation may still be executing in the background.';
      console.error('[API Timeout]', error.message);
    } else if (error.request) {
      errorMessage = 'Unable to connect to the backend server. Please verify the FastAPI service is running on ' + API_BASE_URL;
      console.error('[API Network Error]', error.message);
    }

    return Promise.reject(new Error(errorMessage));
  }
);

export default apiClient;
