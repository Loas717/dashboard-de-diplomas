import axios, { AxiosInstance, AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

// API Configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
//let isProd = true;

const api: AxiosInstance = axios.create({
    baseURL: API_BASE_URL, 
});

api.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
        if (typeof window !== 'undefined') {
            const tokenAtual = localStorage.getItem('UNICERTtoken');
            const publicAuthEndpoints = [
                '/auth/login',
                '/auth/register',
                '/auth/registrar',
                '/auth/verify-email',
                '/auth/resend-verification',
            ]
            const isPublicAuthEndpoint = publicAuthEndpoints.some((endpoint) =>
                config.url?.startsWith(endpoint)
            )

            if (tokenAtual && config.headers && !isPublicAuthEndpoint) {
                config.headers.Authorization = `Bearer ${tokenAtual}`;
            }
        }
        return config;
    },
    (error: AxiosError) => {
        return Promise.reject(error);
    }
);

api.interceptors.response.use(
    (response: AxiosResponse) => {
        return response;
    },
    (error: AxiosError) => {
        if (error.response && error.response.status === 401) {
            const publicAuthEndpoints = [
                '/auth/login',
                '/auth/register',
                '/auth/registrar',
                '/auth/verify-email',
                '/auth/resend-verification',
            ]
            const isPublicAuthEndpoint = publicAuthEndpoints.some((endpoint) =>
                error.config?.url?.startsWith(endpoint)
            )

            if (typeof window !== 'undefined' && !isPublicAuthEndpoint) {
                localStorage.removeItem('UNICERTtoken');
                window.location.href = '/login';
            }
        }
        return Promise.reject(error);
    }
);

export { api };