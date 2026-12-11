(() => {
  const WHATSAPP_NUMBER = '917888750806';

  const navbar = document.getElementById('navbar');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const leadForm = document.getElementById('leadForm');
  const formError = document.getElementById('formError');
  const formStatus = document.getElementById('formStatus');
  const goalSelect = document.getElementById('goal');
  const heroImage = document.querySelector('.hero-img');

  if (heroImage) {
    heroImage.addEventListener('error', () => {
      heroImage.hidden = true;
      const note = document.querySelector('.hero-image-note');
      if (note) note.textContent = 'Illustrative photo temporarily unavailable';
    }, { once: true });
  }

  document.querySelectorAll('.bento-photo').forEach((image) => {
    image.addEventListener('error', () => {
      const fallback = document.createElement('div');
      fallback.className = 'photo-placeholder';
      fallback.innerHTML = '<span>ILLUSTRATIVE PHOTO<br>TEMPORARILY UNAVAILABLE</span>';
      image.replaceWith(fallback);
    }, { once: true });
  });

  const liveGymStatus = document.getElementById('liveGymStatus');
  const reviewsGrid = document.getElementById('reviewsGrid');
  const reviewsMeta = document.getElementById('reviewsMeta');

  // 1. Live IST Gym Status Badge
  function updateLiveGymStatus() {
    if (!liveGymStatus) return;
    const now = new Date();
    const istParts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).formatToParts(now);

    const get = (type) => istParts.find((p) => p.type === type)?.value || '';
    const day = get('weekday');
    const minutes = Number(get('hour')) * 60 + Number(get('minute'));

    let statusText = 'Closed • Opens 5:30 AM';
    if (day === 'Sun') {
      statusText = 'Closed Sunday • Opens Mon 5:30 AM';
    } else if (minutes >= 330 && minutes < 660) {
      statusText = 'Open Now • Morning Batch (5:30 AM – 11:00 AM)';
    } else if (minutes >= 660 && minutes < 960) {
      statusText = 'Open Now • Ladies’ Special Slot (11:00 AM – 4:00 PM)';
    } else if (minutes >= 960 && minutes < 1320) {
      statusText = 'Open Now • Evening Batch (4:00 PM – 10:00 PM)';
    }

    liveGymStatus.textContent = `Palm City, Kohara • ${statusText}`;
  }
  updateLiveGymStatus();

  // 2. Scroll Reveal Animations (IntersectionObserver)
  const revealTargets = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && revealTargets.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    revealTargets.forEach((el) => observer.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add('is-visible'));
  }

  // 3. Navbar scroll state
  const handleScroll = () => {
    if (window.scrollY > 24) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  };
  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();

  // 4. Mobile menu toggle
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
    mobileMenuBtn.addEventListener('click', () => {
      setMenuOpen(mobileMenuBtn.getAttribute('aria-expanded') !== 'true');
    });
    mobileDrawer.inert = true;
    mobileDrawer.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenuOpen(false)));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && mobileMenuBtn.getAttribute('aria-expanded') === 'true') setMenuOpen(false);
    });
  }

  // 5. Pre-select fitness goal when clicking a program card CTA
  document.querySelectorAll('.card-link[data-goal]').forEach((link) => {
    link.addEventListener('click', () => {
      const targetGoal = link.getAttribute('data-goal');
      if (goalSelect && targetGoal) {
        goalSelect.value = targetGoal;
      }
      const nameInput = document.getElementById('fullName');
      if (nameInput) {
        setTimeout(() => nameInput.focus(), 450);
      }
    });
  });

  // 6. Real-Time Reviews Loader & Submission
  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[ch]));
  }

  function getInitials(name) {
    return String(name || 'MF')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'MF';
  }

  function renderReviews(reviews) {
    if (!reviewsGrid) return;
    if (!reviews.length) {
      reviewsGrid.innerHTML = '<div class="empty-state"><p>Google reviews are unavailable right now. View the latest reviews on Google Maps.</p></div>';
      return;
    }
    reviewsGrid.innerHTML = reviews.slice(0, 6).map((r) => {
      const rating = Math.max(1, Math.min(5, Number(r.rating) || 5));
      const stars = '★'.repeat(rating);
      return `
        <article class="glass-card review-card">
          <div class="stars" aria-label="${rating} out of 5 stars">${stars}</div>
          <p class="review-text">“${escapeHtml(r.text)}”</p>
          <div class="reviewer">
            <div class="avatar" aria-hidden="true">${escapeHtml(getInitials(r.author))}</div>
            <div><strong>${escapeHtml(r.author)}</strong><span>Google Maps • ${escapeHtml(r.relativeTime || 'Verified')}</span></div>
          </div>
        </article>`;
    }).join('');
  }

  async function loadReviews() {
    if (!reviewsGrid) return;
    try {
      const res = await fetch('/api/reviews');
      if (!res.ok) throw new Error('Reviews API error');
      const data = await res.json();
      const verifiedReviews = data.source === 'google' && Array.isArray(data.reviews) ? data.reviews : [];
      if (reviewsMeta) {
        reviewsMeta.textContent = verifiedReviews.length && data.rating
          ? `Google Maps rating: ${data.rating} ★ (${data.userRatingCount || verifiedReviews.length} reviews)`
          : 'Google reviews are unavailable right now. Check Google Maps for current reviews.';
      }
      renderReviews(verifiedReviews);
    } catch {
      if (reviewsMeta) reviewsMeta.textContent = 'Google reviews are unavailable right now. Check Google Maps for current reviews.';
      renderReviews([]);
    }
  }
  loadReviews();
  // 7. Lead form -> save to Node.js backend & open pre-filled WhatsApp message
  if (leadForm) {
    leadForm.addEventListener('submit', async (event) => {
      event.preventDefault();

      const fullName = document.getElementById('fullName').value.trim();
      const phone = document.getElementById('phone').value.trim();
      const goal = document.getElementById('goal').value;
      const batch = document.getElementById('batch').value;
      const submitBtn = leadForm.querySelector('button[type="submit"]');

      const digitsOnly = phone.replace(/\D/g, '');
      if (fullName.length < 2) {
        formError.textContent = 'Please enter your full name.';
        formError.hidden = false;
        return;
      }

      if (digitsOnly.length < 10) {
        formError.textContent = 'Please enter a valid 10-digit phone or WhatsApp number.';
        formError.hidden = false;
        return;
      }

      formError.hidden = true;
      if (submitBtn) submitBtn.disabled = true;

      const fallbackMessage = [
        'Hi Mission Fitness Gym (Palm City, Kohara)!',
        'I would like to claim my Free Trial Pass:',
        `• Name: ${fullName}`,
        `• Phone: ${phone}`,
        `• Fitness Goal: ${goal}`,
        `• Preferred Batch: ${batch}`
      ].join('\n');
      let waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(fallbackMessage)}`;

      try {
        const res = await fetch('/api/leads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fullName, phone, goal, batch })
        });
        if (res.ok) {
          const data = await res.json();
          if (data.whatsappUrl) {
            waUrl = data.whatsappUrl;
          }
          formStatus.textContent = 'Saved! Opening WhatsApp with your trial pass request…';
        } else {
          formStatus.textContent = 'Opening WhatsApp with your trial pass request…';
        }
      } catch {
        formStatus.textContent = 'Opening WhatsApp with your trial pass request…';
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }

      formStatus.style.color = '#A3E635';
      window.open(waUrl, '_blank', 'noopener,noreferrer');
      leadForm.reset();
    });
  }
})();
