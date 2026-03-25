import { NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'
import type { NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  const token = await getToken({ req: request })
  const isLoginPage = request.nextUrl.pathname.startsWith('/login')

  // Если нет токена и это не страница логина - редирект на логин
  if (!token && !isLoginPage) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Если есть токен и мы на странице логина - редирект на главную
  if (token && isLoginPage) {
    return NextResponse.redirect(new URL('/', request.url))
  }

  return NextResponse.next()
}

// Защищаем все роуты кроме логина, api и статики
export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
}