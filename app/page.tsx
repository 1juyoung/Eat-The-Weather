'use client';

import Link from 'next/link';
import { RefreshCw } from 'lucide-react';
import * as React from 'react';
import { ComboboxDemo } from './components/ComBoBox';
import { LocateFixed } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useUserStore } from '@/store/userStore';
import { useCurrentWeather } from '@/lib/hooks/useWeather';
import { useAutoLocation } from '@/lib/hooks/useAutoLocation';
import Image from 'next/image';

export default function HomePage() {
  useAutoLocation();
  const userName = useUserStore((state) => state.user.nickname);
  const regionName = useUserStore((state) => state.selectedWeatherRegion?.name);
  const userTemperatureSensitivity = useUserStore(
    (state) => state.user.temperature_sensitivity
  );

  const { selectedWeatherRegion } = useUserStore();
  const { lat, lon } = selectedWeatherRegion ?? {};
  const {
    data: weather,
    isLoading,
    refetch: refetchCurrentWeather,
  } = useCurrentWeather(lat, lon, regionName);
  const [refreshTime, setRefreshTime] = React.useState<string>('');
  const [isSpinning, setIsSpinning] = React.useState(false); // 🌀 추가

  const getNowTimeLabel = () => {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const date = String(now.getDate()).padStart(2, '0');
    const hour = String(now.getHours()).padStart(2, '0');
    const minute = String(now.getMinutes()).padStart(2, '0');
    const weekday = ['일', '월', '화', '수', '목', '금', '토'][now.getDay()];
    return `${month}.${date} (${weekday}) ${hour}:${minute} 현재`;
  };

  const handleRefreshTime = () => {
    setIsSpinning(true); // 회전 시작
    setRefreshTime(getNowTimeLabel()); // 시간 갱신
    refetchCurrentWeather();
    setTimeout(() => {
      setIsSpinning(false); // 회전 멈춤
    }, 500); // 1초 후 정지
  };

  // 기온 구간: 3 더움(23℃ 이상) · 2 따뜻함(15~23) · 1 쌀쌀함(6~15) · 0 추움(6℃ 미만)
  const getTempLevel = (temp: number) =>
    temp >= 23 ? 3 : temp >= 15 ? 2 : temp >= 6 ? 1 : 0;

  // 체질별 문구 (-1 추위를 많이 탐 · 0 보통 · 1 더위를 많이 탐)
  const WEATHER_MESSAGES: Record<number, Record<number, string>> = {
    3: {
      [-1]: '얇은 셔츠가 어울리는 날씨에요!',
      0: '민소매가 어울리는 날씨에요!',
      1: '수영복이 어울리는 날씨에요! 땀샘 폭발 🔥',
    },
    2: {
      [-1]: '트렌치코트가 어울리는 날씨에요!',
      0: '얇은 셔츠가 어울리는 날씨에요!',
      1: '민소매가 어울리는 날씨에요!',
    },
    1: {
      [-1]: '패딩이 어울리는 날씨에요!',
      0: '트렌치코트가 어울리는 날씨에요!',
      1: '얇은 셔츠가 어울리는 날씨에요!',
    },
    0: {
      [-1]: '오늘의 OOTD: 살아남기 💀',
      0: '패딩이 어울리는 날씨에요!',
      1: '패딩이 어울리는 날씨에요!',
    },
  };

  const temp = weather?.main?.temp;
  const sensitivity = userTemperatureSensitivity ?? 0;
  const tempLevel = temp === undefined ? undefined : getTempLevel(temp);

  // 패딩이 필요한 날(추위를 타는 사람은 쌀쌀한 날부터)은 추운 테루루
  const weatherImg =
    tempLevel === 0 || (tempLevel === 1 && sensitivity === -1)
      ? '/cold.png'
      : '/sun.png';
  const weatherMessage =
    tempLevel === undefined ? undefined : WEATHER_MESSAGES[tempLevel][sensitivity];

  return (
    <main className="justify-center items-center flex flex-col h-screen w-full">
      <div className="flex flex-col">
        {/* 날짜 + 새로고침 아이콘 */}
        <div className="flex self-end items-center gap-2 mr-3.5">
          <span className="text-sm">{refreshTime || getNowTimeLabel()}</span>
          <RefreshCw
            className={`text-gray-400 w-4 h-4 cursor-pointer transition-transform ${
              isSpinning ? 'animate-spin' : ''
            }`}
            onClick={handleRefreshTime}
          />
        </div>

        {/* 위치 아이콘 + 콤보박스 */}
        <div className="flex items-center">
          <LocateFixed className="mr-2" />
          <ComboboxDemo />
        </div>
      </div>

      <div className="justify-center items-center flex flex-col">
        {/* 온도 */}
        <div className="text-6xl font-bold mt-3">
          {weather?.main?.temp?.toFixed(1)}ºC
        </div>

        {/* 온도에 맞는 테루루 이미지 */}
        <Image
          src={weatherImg}
          alt="현재 날씨 이미지"
          width={320}
          height={320}
          className="w-auto h-65 md:h-80 mt-3"
          priority
        />
        {/* 날씨 설명 */}
        <div className="mt-4 font-bold">{userName || '테루루'}님, </div>
        <div className="font-bold">
          {weatherMessage}
        </div>
        {/* 게시판 버튼 */}
        <Link href="/posts">
          <Button
            variant="outline"
            className="w-100 md: w-90 h-11 m-2 mt-3 bg-red-300 rounded-4xl font-bold cursor-pointer"
          >
            {regionName?.split(' ')[1]} 유저들의 실시간 날씨는? <br />
            당신의 날씨를 공유해주세요! ⛅️
          </Button>
        </Link>
      </div>
    </main>
  );
}
