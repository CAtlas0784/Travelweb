import { ExploreClient } from './client';
import { ExploreView } from './view';

export { metadata } from './page.server';

export default function ExplorePage() {
  return <ExploreClient initial={<ExploreView params={{}} />} />;
}
