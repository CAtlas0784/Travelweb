import { RecommendClient } from './client';
import { RecommendView } from './view';

export { metadata } from './page.server';

export default function RecommendPage() {
  return <RecommendClient initial={<RecommendView params={{}} />} />;
}
