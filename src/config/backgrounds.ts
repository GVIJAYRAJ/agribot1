import { PageId } from '../types/agribot';
import heroFarmlandUrl from '../assets/images/agribot_hero_farmland_1798006846043.jpg';
import seedSowingUrl from '../assets/images/agribot_seed_sowing_1798006843946.jpg';
import cropSprayingUrl from '../assets/images/agribot_crop_spraying_1798006846187.jpg';
import soilMonitoringUrl from '../assets/images/agribot_soil_monitoring_1798006846175.jpg';
import robotControlUrl from '../assets/images/agribot_robot_control_1798006845425.jpg';

export interface PageBackdrop {
  imageUrl: string;
  overlayGradient: string;
  label: string;
  alt: string;
}

export const HERO_FARMLAND_URL = heroFarmlandUrl;
export const SEED_SOWING_URL = seedSowingUrl;
export const CROP_SPRAYING_URL = cropSprayingUrl;
export const SOIL_MONITORING_URL = soilMonitoringUrl;
export const ROBOT_CONTROL_URL = robotControlUrl;

export const PAGE_BACKDROPS: Record<PageId, PageBackdrop> = {
  overview: {
    imageUrl: HERO_FARMLAND_URL,
    overlayGradient:
      'linear-gradient(135deg, rgba(11, 46, 27, 0.72) 0%, rgba(18, 61, 38, 0.56) 52%, rgba(11, 46, 27, 0.68) 100%)',
    label: 'Dashboard Overview',
    alt: 'Lush green agricultural farmland with an AgriBot robot moving between sunlit crop rows',
  },
  controls: {
    imageUrl: ROBOT_CONTROL_URL,
    overlayGradient:
      'linear-gradient(135deg, rgba(11, 46, 27, 0.78) 0%, rgba(18, 61, 38, 0.64) 55%, rgba(11, 46, 27, 0.76) 100%)',
    label: 'Robot Control Panel',
    alt: 'Precision geometric green crop rows extending across morning farmland hills',
  },
  sowing: {
    imageUrl: SEED_SOWING_URL,
    overlayGradient:
      'linear-gradient(135deg, rgba(11, 46, 27, 0.72) 0%, rgba(18, 61, 38, 0.54) 50%, rgba(11, 46, 27, 0.7) 100%)',
    label: 'Seed Sowing',
    alt: 'Precision tilled dark agricultural soil furrows with young emerald crop seedlings',
  },
  spraying: {
    imageUrl: CROP_SPRAYING_URL,
    overlayGradient:
      'linear-gradient(135deg, rgba(11, 46, 27, 0.72) 0%, rgba(18, 61, 38, 0.56) 52%, rgba(11, 46, 27, 0.72) 100%)',
    label: 'Crop Spraying',
    alt: 'Elevated view of lush agricultural plantation rows with soft morning irrigation mist',
  },
  soil: {
    imageUrl: SOIL_MONITORING_URL,
    overlayGradient:
      'linear-gradient(135deg, rgba(11, 46, 27, 0.76) 0%, rgba(18, 61, 38, 0.58) 54%, rgba(11, 46, 27, 0.76) 100%)',
    label: 'Soil Monitoring',
    alt: 'Fertile moist dark loam soil with healthy green shoots leading toward sunlit rolling fields',
  },
  gps: {
    imageUrl: ROBOT_CONTROL_URL,
    overlayGradient:
      'linear-gradient(135deg, rgba(11, 46, 27, 0.8) 0%, rgba(18, 61, 38, 0.72) 100%)',
    label: 'GPS Field Tracking',
    alt: 'Aerial precision agricultural field landscape framing live Google Maps tracking',
  },
  analytics: {
    imageUrl: HERO_FARMLAND_URL,
    overlayGradient:
      'linear-gradient(135deg, rgba(11, 46, 27, 0.82) 0%, rgba(18, 61, 38, 0.74) 100%)',
    label: 'Analytics & Logs',
    alt: 'Sunlit agricultural farmland backdrop behind high-contrast field analytics charts',
  },
  gmail: {
    imageUrl: HERO_FARMLAND_URL,
    overlayGradient:
      'linear-gradient(135deg, rgba(11, 46, 27, 0.78) 0%, rgba(18, 61, 38, 0.66) 100%)',
    label: 'Gmail Alerts & Reports',
    alt: 'Green morning farmland backdrop for AgriBot Gmail alert center and report composer',
  },
};
