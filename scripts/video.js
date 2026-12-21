(() => {
  const player = document.querySelector('[data-player]');
  const video = player.querySelector('video');
  const playButton = player.querySelector('button');
  const mobile = matchMedia('(max-width: 700px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let inView = false;

  if (!window.IntersectionObserver || video.error) return;

  function canPlay() {
    return inView && !document.hidden && !video.error;
  }

  function hideFallback() {
    playButton.hidden = true;
    player.classList.remove('has-animated-fallback');
  }

  function showFallback() {
    const visible = canPlay() && video.paused;
    playButton.hidden = mobile.matches || !visible;
    player.classList.toggle(
      'has-animated-fallback',
      mobile.matches && visible && !reducedMotion.matches,
    );
  }

  async function play() {
    if (!canPlay()) return;
    playButton.hidden = true;
    try {
      await video.play();
      hideFallback();
    } catch {
      showFallback();
    }
  }

  function updatePlayback() {
    if (!canPlay()) {
      video.pause();
      hideFallback();
    } else if (reducedMotion.matches) {
      showFallback();
    } else if (video.paused) {
      play();
    }
  }

  const observer = new IntersectionObserver(
    ([entry]) => {
      const visibleHeight = Math.min(innerHeight, entry.boundingClientRect.height);
      const wasInView = inView;
      inView = entry.isIntersecting && entry.intersectionRect.height >= visibleHeight * 0.32;
      if (inView === wasInView) return;
      updatePlayback();
    },
    { threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
  );

  video.controls = false;
  video.muted = true;
  playButton.addEventListener('click', play);
  // A tap can unlock playback if iOS rejected autoplay; it never pauses the video.
  player.addEventListener('click', () => {
    if (mobile.matches && !reducedMotion.matches && video.paused) play();
  });

  function onMotionChange() {
    if (reducedMotion.matches) video.pause();
    updatePlayback();
  }

  function onViewportChange() {
    hideFallback();
    updatePlayback();
  }

  video.addEventListener('error', () => {
    observer.disconnect();
    hideFallback();
    document.removeEventListener('visibilitychange', updatePlayback);
    reducedMotion.removeEventListener('change', onMotionChange);
    mobile.removeEventListener('change', onViewportChange);
  });

  document.addEventListener('visibilitychange', updatePlayback);
  reducedMotion.addEventListener('change', onMotionChange);
  mobile.addEventListener('change', onViewportChange);
  observer.observe(player);
})();
