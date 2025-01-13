import axios from 'axios';

export const instance = axios.create({
  baseURL: ' http://localhost:4000/api',
  headers: {
    Accept: 'application/json',
  },
  timeout: 5000,
  timeoutErrorMessage: 'timeout error',
});
