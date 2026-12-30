(() => {
  const filters = document.querySelector('#portfolio-video');
  const gallery = document.querySelector('.video-gallery');
  const genres = gallery.querySelectorAll('.short-filters button');
  const shorts = gallery.querySelectorAll('#shorts li');
  const count = document.querySelector('#short-count');

  function selectGenre(button) {
    genres.forEach((item) => item.setAttribute('aria-pressed', item === button));
    let visible = 0;
    shorts.forEach((short) => {
      short.hidden = button.dataset.genre !== 'all' && button.dataset.genre !== short.dataset.genre;
      if (!short.hidden) visible++;
    });
    count.textContent = visible + '편';
  }
  genres.forEach((button) => button.addEventListener('click', () => selectGenre(button)));

  // app.js handles the project cards. Keep the gallery in sync with the same filters.
  function syncGallery() {
    const active = filters.querySelector('.active');
    const videoOnly = active.dataset.filter === '영상';
    filters.querySelectorAll('button').forEach((button) => {
      button.setAttribute('aria-pressed', button === active);
    });
    gallery.hidden = !videoOnly && active.dataset.filter !== 'ALL';
    gallery.classList.toggle('video-only', videoOnly);
    selectGenre(genres[0]);
  }
  filters.addEventListener('click', (event) => {
    const button = event.target.closest('.filter-btn');
    if (!button) return;
    syncGallery();
    const url = new URL(location.href);
    if (button.dataset.filter === '영상') url.hash = filters.id;
    else if (url.hash === '#' + filters.id) url.hash = '';
    history.replaceState(history.state, '', url);
  });
  function openVideoTab() {
    if (location.hash === '#' + filters.id) filters.querySelector('[data-filter="영상"]').click();
  }
  syncGallery();
  openVideoTab();
  window.addEventListener('hashchange', openVideoTab);

  const dialog = document.querySelector('.video-dialog');
  const player = dialog.querySelector('.video-player');
  const source = dialog.querySelector('.video-source');
  gallery.addEventListener('click', (event) => {
    const link = event.target.closest('.video-preview');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !dialog.showModal) return;
    event.preventDefault();
    const title = link.querySelector('strong').textContent;
    const youtubeId = new URL(link.href).searchParams.get('v');
    document.querySelector('#video-title').textContent = title;
    source.href = link.href;
    source.textContent = youtubeId ? '유튜브에서 보기 ↗' : '원본 영상 보기 ↗';
    dialog.classList.toggle('landscape', !!link.closest('.landscape'));
    const media = document.createElement(youtubeId ? 'iframe' : 'video');
    media.title = title;
    if (youtubeId) {
      media.allow = 'autoplay; fullscreen; picture-in-picture';
      media.src = 'https://www.youtube-nocookie.com/embed/' + youtubeId + '?autoplay=1&playsinline=1&rel=0';
    } else {
      media.controls = true;
      media.playsInline = true;
      media.autoplay = true;
      media.poster = link.querySelector('img').src;
      media.src = link.href;
    }
    player.replaceChildren(media);
    dialog.showModal();
  });

  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    const video = player.querySelector('video');
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    player.replaceChildren();
  });
})();
