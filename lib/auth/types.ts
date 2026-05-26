// 인증 관련 공통 타입

export interface AuthUser {
  id: string
  email: string
  name: string | null
}

export interface AuthSession {
  user: AuthUser
}
