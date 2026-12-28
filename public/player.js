const apiUrl = 'https://www.youtube.com/iframe_api';
const pauseGracePeriod = 1000;

let apiPromise;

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

export async function createPlayer({ element, onPause, onError, onBlocked }) {
  const YT = await loadApi();
  let pauseTimer;

  const player = await new Promise((resolve) => {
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
