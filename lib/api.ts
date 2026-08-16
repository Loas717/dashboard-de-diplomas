import axios, { AxiosInstance, AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

// API Configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
let isProd = true;

const api: AxiosInstance = axios.create({
    baseURL: isProd ? 'unichain-gcbmb6d4htgthkbd.brazilsouth-01.azurewebsites.net/' : 'http://localhost:3001/', 
});

api.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
        if (typeof window !== 'undefined') {
            const tokenAtual = localStorage.getItem('UNICERTtoken');
            
            if (tokenAtual && config.headers) {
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
            if (typeof window !== 'undefined') {
                localStorage.removeItem('UNICERTtoken');
                window.location.href = '/';
            }
        }
        return Promise.reject(error);
    }
);

export { api };