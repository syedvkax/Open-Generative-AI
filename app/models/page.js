import { permanentRedirect } from 'next/navigation';

// The model list lives on /explore.
export default function ModelsIndex() {
  permanentRedirect('/explore');
}
