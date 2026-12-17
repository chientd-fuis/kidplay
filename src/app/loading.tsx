import CuteLoader from '@/components/CuteLoader';

// Shown while a page is being prepared on the server (first visit, slow database).
export default function Loading() {
  return <CuteLoader />;
}
