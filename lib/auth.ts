import { jwtDecode } from 'jwt-decode'

export interface JwtPayload {
  exp?: number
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
