import { GoogleLoginButton } from "@/components/auth/google-login-button"

export default function LoginPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-bold">로그인</h1>
        <p className="text-sm text-muted-foreground">
          Google 계정으로 워크스페이스에 접속하세요
        </p>
      </div>
      <GoogleLoginButton />
    </div>
  )
}
