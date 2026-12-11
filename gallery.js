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
    mobileMenuBtn.addEventListener('click', () => {
      const isOpen = mobileMenuBtn.getAttribute('aria-expanded') === 'true';
      mobileMenuBtn.setAttribute('aria-expanded', String(!isOpen));
      mobileDrawer.setAttribute('aria-hidden', String(isOpen));
      mobileDrawer.classList.toggle('open', !isOpen);
    });
  }

  function openLightbox(index) {
    if (!visiblePhotos.length) return;
    activeIndex = (index + visiblePhotos.length) % visiblePhotos.length;
    const item = visiblePhotos[activeIndex];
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
          <p>No photos in this category yet. Switch to <strong>All Photos</strong> or connect your Google Place ID in <code>.env</code> to sync Google Maps uploads.</p>
        </div>`;
      return;
    }

    galleryGrid.innerHTML = visiblePhotos.map((photo, idx) => `
      <figure class="gallery-card reveal-ready" style="transition-delay: ${Math.min(idx * 60, 360)}ms" data-index="${idx}">
        <img src="${photo.url}" alt="${photo.title}" loading="lazy">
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
        card.addEventListener('click', () => {
          openLightbox(Number(card.dataset.index));
        });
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
      id: 'strength-1',
      category: 'strength',
      tag: 'Strength Zone',
      title: 'Power Racks & Calibrated Barbells',
      caption: 'Heavy-duty squat stations and Olympic lifting platforms.',
      url: 'https://images.unsplash.com/photo-1623874106686-5be2b325c8f1?auto=format&fit=crop&w=1400&q=80'
    },
    {
      id: 'strength-2',
      category: 'strength',
      tag: 'Free Weights',
      title: 'Organized Dumbbell & Plate Wall',
      caption: 'Complete range of rubber-coated dumbbells for progressive overload.',
      url: 'https://images.unsplash.com/photo-1590487988256-9ed24133863e?auto=format&fit=crop&w=1400&q=80'
    },
    {
      id: 'cardio-1',
      category: 'cardio',
      tag: 'Cardio Deck',
      title: 'Commercial Treadmills & Conditioning',
      caption: 'Dedicated endurance zone for fat loss and cardiovascular stamina.',
      url: 'https://images.unsplash.com/photo-1775993167571-cd1ff4cadada?auto=format&fit=crop&w=1400&q=80'
    },
    {
      id: 'functional-1',
      category: 'functional',
      tag: 'Functional Turf',
      title: 'Battle Ropes & Athletic Conditioning',
      caption: 'High-intensity conditioning tools for explosive strength and core.',
      url: 'https://plus.unsplash.com/premium_photo-1661301057249-bd008eebd06a?auto=format&fit=crop&w=1400&q=80'
    },
    {
      id: 'machines-1',
      category: 'strength',
      tag: 'Hygiene & Layout',
      title: 'Plate-Loaded Biomechanic Machines',
      caption: 'Spacious, sanitized training floor with zero cramped aisles.',
      url: 'https://images.unsplash.com/photo-1778828494354-9b717d36dc99?auto=format&fit=crop&w=1400&q=80'
    },
    {
      id: 'strength-3',
      category: 'strength',
      tag: 'Barbell Zone',
      title: 'Deadlift & Compound Lifting Floor',
      caption: 'Dedicated platforms for squats, deadlifts, and heavy barbell work.',
      url: 'https://images.unsplash.com/photo-1605296867724-fa87a8ef53fd?auto=format&fit=crop&w=1400&q=80'
    },
    {
      id: 'strength-4',
      category: 'google-maps',
      tag: 'Dumbbell Rack',
      title: 'Full Dumbbell Progression Lineup',
      caption: '2.5 kg to 50 kg dumbbells racked cleanly for every split.',
      url: 'https://images.unsplash.com/photo-1775993699105-4d18bcac7e54?auto=format&fit=crop&w=1400&q=80'
    },
    {
      id: 'functional-2',
      category: 'functional',
      tag: 'Kettlebell & Core',
      title: 'Kettlebell Conditioning Station',
      caption: 'Functional strength, mobility, and high-calorie burn circuits.',
      url: 'https://plus.unsplash.com/premium_photo-1671028546491-f70b21a32cc2?auto=format&fit=crop&w=1400&q=80'
    },
    {
      id: 'cardio-2',
      category: 'cardio',
      tag: 'HIIT & Stamina',
      title: 'High-Intensity Battle Rope Zone',
      caption: 'Metabolic conditioning equipment for fat loss and athletic endurance.',
      url: 'https://plus.unsplash.com/premium_photo-1682096753944-875d4f37c8d4?auto=format&fit=crop&w=1400&q=80'
    }
  ];

  async function loadGallery() {
    try {
      const res = await fetch('/api/gallery');
      if (!res.ok) throw new Error('Gallery API error');
      const data = await res.json();
      allPhotos = Array.isArray(data.photos) && data.photos.length ? data.photos : FALLBACK_GALLERY;
      if (data.source === 'google') {
        gallerySourceText.textContent = `Live from Google Maps (${allPhotos.length} photos)`;
        galleryNotice.hidden = true;
      } else {
        gallerySourceText.textContent = `Facility Showcase (${allPhotos.length} photos)`;
        galleryNotice.hidden = false;
      }
      renderGallery('all');
    } catch {
      allPhotos = FALLBACK_GALLERY;
      gallerySourceText.textContent = `Facility Showcase (${allPhotos.length} photos)`;
      galleryNotice.hidden = false;
      renderGallery('all');
    }
  }

  loadGallery();
})();
