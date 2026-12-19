import { useEffect, useState } from 'react';
import { useUserStore } from '@/store/userStore';
import { useFavoriteRegion } from '@/store/useFavoriteRegion';
import geoFindMe from '@/utils/geo';
import { Region } from '@/domain/entities/Region';

const DEFAULT_REGION = {
  region_id: 'b32f5114-e015-4ac5-afba-0375f6e2c5c5',
  name: '서울특별시 중구',
  lat: 37.5638077703601,
  lon: 126.997555182293,
};

export const useAutoLocation = () => {
  const { selectedRegion, setSelectedRegion } = useFavoriteRegion();
  const { selectedWeatherRegion, setSelectedWeatherRegion } = useUserStore(); // ✅ 날씨 API용
  const [regions, setRegions] = useState<Region[]>([]); // 지역 목록

  const user_id = useUserStore((state) => state.user.user_id);

  useEffect(() => {
    if (!user_id || user_id.trim() === '') return;

    // 즐겨찾기 목록 미리 받아오기
    const fetchFavorites = async () => {
      try {
        const res = await fetch(`/api/region-favorite/${user_id}`);
        if (!res.ok) {
          console.warn('🚫 지역 즐겨찾기 fetch 실패');
          return;
        }
        const data = await res.json();
        setRegions(data);
      } catch (err) {
        console.error('🧨 fetch 실패:', err);
      }
    };

    fetchFavorites();
  }, [user_id]);

  useEffect(() => {
    // 이미 DB 지역으로 설정되어 있으면 아무것도 안 함
    // ('current-location'은 이전 버전에서 저장된 임시 값이라 다시 조회)
    if (
      selectedWeatherRegion &&
      selectedWeatherRegion.region_id !== 'current-location'
    )
      return;

    geoFindMe().then(
      async ({ latitude, longitude }) => {
        const res = await fetch('/api/region', {
          method: 'POST',
          body: JSON.stringify({ latitude, longitude }),
          headers: { 'Content-Type': 'application/json' },
        });

        if (!res.ok) return console.log('res 불가능');
        const regionName = await res.json();

        // 🎯 즐겨찾기 안에서 이 이름이 있는지 먼저 찾아보기!
        const matchedRegion = regions.find((r) => r.name === regionName);

        if (matchedRegion) {
          console.log('매칭 시 region 사용');
          // 🎯 매칭되면 그 region 그대로 사용
          setSelectedWeatherRegion({
            region_id: matchedRegion.region_id,
            name: matchedRegion.name,
            lat: matchedRegion.lat,
            lon: matchedRegion.lon,
          });
        } else {
          // 즐겨찾기에 없으면 DB에서 지역 정보(region_id 포함) 조회
          const regionRes = await fetch(
            `/api/region/${encodeURIComponent(regionName)}`
          );
          const region = regionRes.ok ? await regionRes.json() : null;

          if (region?.region_id) {
            setSelectedWeatherRegion({
              region_id: region.region_id,
              name: region.name,
              lat: region.lat,
              lon: region.lon,
            });
          } else {
            // DB에 없는 지역이면 기본값(서울 중구) 사용
            console.warn('⚠️ 등록되지 않은 지역:', regionName);
            setSelectedWeatherRegion(DEFAULT_REGION);
          }
        }

        setSelectedRegion({
          region_id: 'current-location',
          region_name: '현재 위치',
          lat: latitude,
          lon: longitude,
        });
      },
      (err) => {
        console.warn('⛔ 위치 권한 거부됨', err);

        // 👉 기본값으로 서울 중구 설정
        setSelectedWeatherRegion(DEFAULT_REGION);
      }
    );
  }, [selectedWeatherRegion, setSelectedWeatherRegion]);
};
