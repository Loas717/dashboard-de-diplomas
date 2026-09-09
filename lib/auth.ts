import { jwtDecode } from 'jwt-decode'

export interface JwtPayload {
  exp?: number
  role?: 'instituicao' | 'aluno'
}

export function getUserRole(token: string | null): JwtPayload['role'] | null {
  if (!token) {
    return null
  }

  try {
    return jwtDecode<JwtPayload>(token).role ?? null
  } catch (error) {
    return null
  }
}

export function isTokenValid(token: string | null): boolean {
  if (!token) {
    return false
  }

  try {
    const decoded = jwtDecode<JwtPayload>(token)
    if (!decoded || typeof decoded.exp !== 'number') {
      return false
    }

    const currentTime = Date.now() / 1000
    return decoded.exp > currentTime
  } catch (error) {
    return false
  }
}
