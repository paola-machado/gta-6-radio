import { Button } from '../design-system/button.tsx';
import { Icon } from '../design-system/icon.tsx';
import type { Radio } from '../lib/radio.ts';
import type { PlayableTrack } from '../lib/versions.ts';
import { usePlaylist } from './use-playlist.ts';

function getLabel(isPresent: boolean, isAdding: boolean) {
  if (isPresent) return 'In playlist';
  return isAdding ? 'Adding…' : 'Add to playlist';
}

export function PlaylistButton({ radio, track }: { radio: Radio; track: PlayableTrack }) {
  const { add, isPresent, isAdding } = usePlaylist(radio, track);
  return (
    <Button onClick={add}>
      <Icon name="addToList" />
      <span>{getLabel(isPresent, isAdding)}</span>
    </Button>
  );
}
