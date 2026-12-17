import CuteLoader from '@/components/CuteLoader';

// Inside the parent area the menu stays; only the page part shows the friends hopping.
export default function Loading() {
  return <CuteLoader inline text="Đang tải…" />;
}
