interface YouTubePlayer {
  getIframe: () => HTMLIFrameElement;
  loadVideoById: (options: { videoId: string; startSeconds: number }) => void;
  stopVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  getPlayerState: () => number;
  unMute: () => void;
  setVolume: (volume: number) => void;
}

interface YouTubePlayerOptions {
  host: string;
  width: string;
  height: string;
  playerVars: Record<string, string | number>;
  events: {
    onReady: () => void;
    onError: (event: { data: number }) => void;
    onAutoplayBlocked: () => void;
    onStateChange: (event: { data: number }) => void;
  };
}

interface YouTubeApi {
  Player: new (element: HTMLElement, options: YouTubePlayerOptions) => YouTubePlayer;
  PlayerState: { PLAYING: number; PAUSED: number };
}

declare global {
  interface Window {
    YT: YouTubeApi;
    onYouTubeIframeAPIReady: () => void;
  }
}

export interface PlayerEvents {
  onPause: () => void;
  onError: (code: number) => void;
  onBlocked: () => void;
}

export interface Player {
  play: (videoId: string, startSeconds: number) => void;
  stop: () => void;
  seek: (seconds: number) => void;
  getTime: () => number;
  isPlaying: () => boolean;
  setVolume: (volume: number) => void;
}

const apiUrl = 'https://www.youtube.com/iframe_api';
const pauseGracePeriod = 1000;

let apiPromise: Promise<YouTubeApi> | undefined;

function loadApi() {
  apiPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    window.onYouTubeIframeAPIReady = () => resolve(window.YT);
    script.src = apiUrl;
    script.onerror = () => {
      script.remove();
      apiPromise = undefined;
      reject(new Error('YouTube could not be reached'));
    };
    document.head.append(script);
  });
  return apiPromise;
}

export async function createPlayer(
  screen: HTMLElement,
  { onPause, onError, onBlocked }: PlayerEvents,
): Promise<Player> {
  const YT = await loadApi();
  const element = document.createElement('div');
  screen.replaceChildren(element);
  let pauseTimer: ReturnType<typeof setTimeout> | undefined;

  const player = await new Promise<YouTubePlayer>((resolve) => {
    const instance = new YT.Player(element, {
      host: 'https://www.youtube.com',
      width: '100%',
      height: '100%',
      playerVars: { controls: 0, disablekb: 1, playsinline: 1, rel: 0, origin: location.origin },
      events: {
        onReady: () => resolve(instance),
        onError: ({ data }) => onError(data),
        onAutoplayBlocked: onBlocked,
        onStateChange: ({ data }) => {
          clearTimeout(pauseTimer);
          if (data === YT.PlayerState.PAUSED) pauseTimer = setTimeout(onPause, pauseGracePeriod);
        },
      },
    });
  });

  player.getIframe().title = 'Song video on YouTube';

  return {
    play: (videoId, startSeconds) => player.loadVideoById({ videoId, startSeconds }),
    stop: () => player.stopVideo(),
    seek: (seconds) => player.seekTo(seconds, true),
    getTime: () => player.getCurrentTime(),
    isPlaying: () => player.getPlayerState() === YT.PlayerState.PLAYING,
    setVolume: (volume) => {
      player.unMute();
      player.setVolume(volume);
    },
  };
}
