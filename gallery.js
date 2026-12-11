(() => {
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const galleryGrid = document.getElementById('galleryGrid');
  const gallerySourceText = document.getElementById('gallerySourceText');
  const galleryNotice = document.getElementById('galleryNotice');
  const filterBtns = document.querySelectorAll('.filter-btn');

  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');

  let allPhotos = [];
  let visiblePhotos = [];
  let activeIndex = 0;

  if (mobileMenuBtn && mobileDrawer) {
    const setMenuOpen = (open) => {
      mobileMenuBtn.setAttribute('aria-expanded', String(open));
      mobileDrawer.setAttribute('aria-hidden', String(!open));
      mobileDrawer.inert = !open;
      mobileDrawer.classList.toggle('open', open);
      document.body.classList.toggle('menu-open', open);
      if (open) mobileDrawer.querySelector('a, button')?.focus();
      else mobileMenuBtn.focus();
    };
    mobileMenuBtn.addEventListener('click', () => setMenuOpen(mobileMenuBtn.getAttribute('aria-expanded') !== 'true'));
    mobileDrawer.inert = true;
    mobileDrawer.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenuOpen(false)));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && mobileMenuBtn.getAttribute('aria-expanded') === 'true') setMenuOpen(false);
    });
  }

  function openLightbox(index) {
    if (!visiblePhotos.length) return;
    activeIndex = (index + visiblePhotos.length) % visiblePhotos.length;
    const item = visiblePhotos[activeIndex];
    if (!item.url || item.failed) return;
    lightboxImg.src = item.url;
    lightboxImg.alt = item.title || 'Mission Fitness Gym Photo';
    lightboxCaption.textContent = `${item.title}${item.caption ? ` — ${item.caption}` : ''}`;
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightbox.hidden = true;
    document.body.style.overflow = '';
  }

  lightboxClose.addEventListener('click', closeLightbox);
  lightboxPrev.addEventListener('click', () => openLightbox(activeIndex - 1));
  lightboxNext.addEventListener('click', () => openLightbox(activeIndex + 1));
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener('keydown', (e) => {
    if (lightbox.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') openLightbox(activeIndex - 1);
    if (e.key === 'ArrowRight') openLightbox(activeIndex + 1);
  });

  function renderGallery(filter = 'all') {
    visiblePhotos = filter === 'all'
      ? allPhotos
      : allPhotos.filter((p) => p.category === filter);

    if (!visiblePhotos.length) {
      galleryGrid.innerHTML = `
        <div class="empty-state">
          <p>No authentic gym photos have been added here yet. Check Google Maps or come back later for facility photos.</p>
        </div>`;
      return;
    }

    galleryGrid.innerHTML = visiblePhotos.map((photo, idx) => `
      <figure class="gallery-card reveal-ready ${photo.url ? 'has-photo' : ''}" style="transition-delay: ${Math.min(idx * 60, 360)}ms" data-index="${idx}">
        ${photo.url
          ? `<img src="${photo.url}" alt="${photo.title || 'Mission Fitness Gym photo'}" loading="lazy" decoding="async">`
          : '<div class="gallery-placeholder" aria-label="Authentic Mission Fitness photo will be added here"><span>AUTHENTIC GYM PHOTO<br>TO BE ADDED</span></div>'}
        <figcaption>
          <span class="tag">${photo.tag || 'Mission Fitness'}</span>
          <strong>${photo.title}</strong>
          <small>${photo.caption || ''}</small>
        </figcaption>
      </figure>
    `).join('');

    requestAnimationFrame(() => {
      galleryGrid.querySelectorAll('.gallery-card').forEach((card) => {
        card.classList.add('is-visible');
        if (card.classList.contains('has-photo')) {
          card.addEventListener('click', () => openLightbox(Number(card.dataset.index)));
          card.querySelector('img').addEventListener('error', () => {
            const photo = visiblePhotos[Number(card.dataset.index)];
            if (photo) photo.failed = true;
            card.classList.remove('has-photo');
            card.querySelector('img').remove();
            const fallback = document.createElement('div');
            fallback.className = 'gallery-placeholder';
            fallback.setAttribute('aria-label', 'Image temporarily unavailable');
            fallback.innerHTML = '<span>IMAGE TEMPORARILY<br>UNAVAILABLE</span>';
            card.prepend(fallback);
          }, { once: true });
        }
      });
    });
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      renderGallery(btn.dataset.filter);
    });
  });

  const FALLBACK_GALLERY = [
    {
      id: 'illustrative-strength', category: 'strength', source: 'illustrative', tag: 'Illustrative',
      title: 'Strength Training Inspiration',
      caption: 'Example gym photo only — this is not the Mission Fitness facility.',
      url: 'https://images.unsplash.com/photo-1689877020200-403d8542d95d?auto=format&fit=crop&w=1200&q=78'
    },
    {
      id: 'illustrative-equipment', category: 'strength', source: 'illustrative', tag: 'Illustrative',
      title: 'Fitness Equipment Inspiration',
      caption: 'Example gym photo only — this is not the Mission Fitness facility.',
      url: 'https://images.unsplash.com/photo-1697490562519-3eb03dab6d5f?auto=format&fit=crop&w=1200&q=78'
    }
  ];

  function updateFilters() {
    filterBtns.forEach((btn) => {
      btn.hidden = btn.dataset.filter !== 'all' && !allPhotos.some((photo) => photo.category === btn.dataset.filter);
    });
  }

  async function loadGallery() {
    try {
      const res = await fetch('/api/gallery');
      if (!res.ok) throw new Error('Gallery API error');
      const data = await res.json();
      const realPhotos = Array.isArray(data.photos)
        ? data.photos.filter((photo) => ['google', 'local'].includes(photo.source) && photo.url)
        : [];
      allPhotos = realPhotos.length ? realPhotos : FALLBACK_GALLERY;
      updateFilters();
      if (realPhotos.length && data.source === 'google') {
        gallerySourceText.textContent = `Real Google Maps photos (${allPhotos.length})`;
        galleryNotice.hidden = true;
      } else if (realPhotos.length) {
        gallerySourceText.textContent = `Real gym photos (${allPhotos.length})`;
        galleryNotice.hidden = true;
      } else {
        gallerySourceText.textContent = 'Illustrative reference photos';
        galleryNotice.hidden = false;
      }
      renderGallery('all');
    } catch {
      allPhotos = FALLBACK_GALLERY;
      updateFilters();
      gallerySourceText.textContent = 'Illustrative reference photos';
      galleryNotice.hidden = false;
      renderGallery('all');
    }
  }

  loadGallery();
})();
