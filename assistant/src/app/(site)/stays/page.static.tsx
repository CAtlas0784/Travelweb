import { StaysClient } from './client';
import { StaysView } from './view';

export { metadata } from './page.server';

export default function StaysPage() {
  return <StaysClient initial={<StaysView params={{}} />} />;
}
