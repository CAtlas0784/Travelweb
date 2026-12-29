import { SearchClient } from './client';
import { SearchView } from './view';

export { metadata } from './page.server';

export default function SearchPage() {
  return <SearchClient initial={<SearchView params={{}} />} />;
}
