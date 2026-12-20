(() => {
  const player = document.querySelector('[data-player]');
  const video = player.querySelector('video');
  const playButton = player.querySelector('button');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let inView = false;

  if (!window.IntersectionObserver || video.error) return;

  // Manual playback is a fallback for reduced motion or blocked autoplay.
  async function play() {
    playButton.hidden = true;
    try {
      await video.play();
    } catch {
      playButton.hidden = !inView || document.hidden || !video.paused || Boolean(video.error);
    }
  }

  function updatePlayback() {
    if (!inView || document.hidden) {
      video.pause();
      playButton.hidden = true;
    } else if (reducedMotion.matches) {
      playButton.hidden = !video.paused;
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
  video.addEventListener('error', () => {
    observer.disconnect();
    playButton.hidden = true;
    video.controls = true;
    document.removeEventListener('visibilitychange', updatePlayback);
    reducedMotion.removeEventListener('change', onMotionChange);
  });

  function onMotionChange() {
    if (reducedMotion.matches) video.pause();
    updatePlayback();
  }

  document.addEventListener('visibilitychange', updatePlayback);
  reducedMotion.addEventListener('change', onMotionChange);
  observer.observe(player);
})();
