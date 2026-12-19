'use client';
import { Suspense } from 'react';

import { api } from '@/lib/axios';
import { useUserStore } from '@/store/userStore';
import { User } from '@/domain/entities/User'; 
import { useSearchParams, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import LoadingBar from '@/app/components/LoadingBar';

interface KakaoLoginRes {
  user: User;
  accessToken: string;
  refreshToken: string;
}

function KakaoCallbackPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const code = searchParams.get('code');
  const from = searchParams.get('state'); 
  const { setTempUser } = useUserStore();

  useEffect(() => {
    if (!code || !from) return;

    const handleKakao = async () => {
      try {
        const res = await api.post<KakaoLoginRes>('/auth/kakao', {
          code,
          from,
        });

        if (from === 'login') {
          
          const { user, accessToken, refreshToken } = res.data;
          localStorage.setItem('accessToken', accessToken);
          localStorage.setItem('refreshToken', refreshToken);

          const userRes = await api.get<User>(`/user/${user.email}`);

          useUserStore
            .getState()
            .setUser({ ...userRes.data, isAuthenticated: true });
          useUserStore.getState().setPersistMode('post-login');

          alert('로그인 성공 ! 홈페이지로 이동합니다.');
          router.push('/');
        }

        if (from === 'signup') {

          const { user } = res.data;
          setTempUser({ user_id: user.user_id });
          alert("회원가입 성공 ! 온보딩 페이지로 이동합니다.");
          router.replace('/onboarding');
        }
      } catch (err: any) {
        if (from === 'login' && err.response?.data?.message === '존재하지 않는 이메일입니다.') {
          router.replace('/auth/sign-up');
        } else {
          alert(err.response?.data?.message || '카카오 인증 실패');
          router.replace('/auth/login');
        }
      }
    };

    handleKakao();
  }, [code, from, router]);

  return (
    <div className="flex flex-col justify-center items-center"
    style={{ height: 'calc(100vh - 64px)' }}>
      <LoadingBar />
    </div>
  );
}

// useSearchParams를 쓰는 페이지는 Suspense로 감싸야 빌드(정적 생성)가 가능함
export default function KakaoCallbackPage() {
  return (
    <Suspense fallback={null}>
      <KakaoCallbackPageContent />
    </Suspense>
  );
}
