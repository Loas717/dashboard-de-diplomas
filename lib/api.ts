import axios, { AxiosInstance, AxiosError, AxiosResponse } from 'axios';

// API Configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
let isProd = false;
const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

const api = axios.create({
    baseURL: isProd ? 'https://teste.com/api' : 'http://localhost:3001/', 
    headers: {
        Authorization: token ? `Bearer ${token}` : '',
    },
});

export { api };
