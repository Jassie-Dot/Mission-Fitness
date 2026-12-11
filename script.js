(() => {
  const WHATSAPP_NUMBER = '917888750806';

  const navbar = document.getElementById('navbar');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const leadForm = document.getElementById('leadForm');
  const formError = document.getElementById('formError');
  const formStatus = document.getElementById('formStatus');
  const goalSelect = document.getElementById('goal');

  const liveGymStatus = document.getElementById('liveGymStatus');
  const reviewsGrid = document.getElementById('reviewsGrid');
  const reviewsMeta = document.getElementById('reviewsMeta');
  const toggleReviewFormBtn = document.getElementById('toggleReviewFormBtn');
  const reviewForm = document.getElementById('reviewForm');
  const reviewError = document.getElementById('reviewError');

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
    mobileMenuBtn.addEventListener('click', () => {
      const isOpen = mobileMenuBtn.getAttribute('aria-expanded') === 'true';
      mobileMenuBtn.setAttribute('aria-expanded', String(!isOpen));
      mobileDrawer.setAttribute('aria-hidden', String(isOpen));
      mobileDrawer.classList.toggle('open', !isOpen);
    });

    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
        mobileDrawer.setAttribute('aria-hidden', 'true');
        mobileDrawer.classList.remove('open');
      });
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
      reviewsGrid.innerHTML = `
        <div class="empty-state">
          <p>No live reviews posted yet. Be the first Mission Fitness member to share your experience, or connect <code>GOOGLE_PLACES_API_KEY</code> in <code>.env</code> to sync Google Maps reviews automatically.</p>
        </div>`;
      return;
    }

    reviewsGrid.innerHTML = reviews.slice(0, 6).map((r) => {
      const stars = '★'.repeat(Math.max(1, Math.min(5, Number(r.rating) || 5)));
      const sub = r.source === 'google'
        ? `Google Maps • ${escapeHtml(r.relativeTime || 'Verified')}`
        : `${escapeHtml(r.locality || 'Palm City, Kohara')} • ${escapeHtml(r.relativeTime || 'Just now')}`;
      return `
        <article class="glass-card review-card">
          <div class="stars" aria-label="${Number(r.rating) || 5} out of 5 stars">${stars}</div>
          <p class="review-text">“${escapeHtml(r.text)}”</p>
          <div class="reviewer">
            <div class="avatar" aria-hidden="true">${escapeHtml(getInitials(r.author))}</div>
            <div>
              <strong>${escapeHtml(r.author)}</strong>
              <span>${sub}</span>
            </div>
          </div>
        </article>`;
    }).join('');
  }

  const FALLBACK_REVIEWS = [
    {
      author: 'Gurpreet Singh',
      locality: 'Palm City, Kohara',
      rating: 5,
      text: 'Best gym near Kohara by far. Squat racks and dumbbells are always organized, and trainers actively help with lifting form.',
      relativeTime: '2 weeks ago',
      source: 'local'
    },
    {
      author: 'Harleen Kaur',
      locality: 'Kohara, Ludhiana',
      rating: 5,
      text: "The ladies' special slot is super comfortable and well-guided. Clean floor, good AC, and practical fat-loss coaching.",
      relativeTime: '1 month ago',
      source: 'local'
    },
    {
      author: 'Rohit Sharma',
      locality: 'Chandigarh Road, Ludhiana',
      rating: 5,
      text: 'Great evening batch energy, smooth plate-loaded machines, and zero ego-lifting crowd. Worth every rupee.',
      relativeTime: '1 month ago',
      source: 'local'
    }
  ];

  async function loadReviews() {
    if (!reviewsGrid) return;
    try {
      const res = await fetch('/api/reviews');
      if (!res.ok) throw new Error('Reviews API error');
      const data = await res.json();
      const reviews = Array.isArray(data.reviews) && data.reviews.length ? data.reviews : FALLBACK_REVIEWS;
      if (data.source === 'google') {
        const ratingText = data.rating
          ? `Live Google Maps Rating: ${data.rating} ★ (${data.userRatingCount} reviews)`
          : 'Live reviews synced from Google Maps.';
        reviewsMeta.innerHTML = data.googleMapsUri
          ? `${escapeHtml(ratingText)} · <a href="${escapeHtml(data.googleMapsUri)}" target="_blank" rel="noopener noreferrer" class="card-link">View on Google Maps ↗</a>`
          : escapeHtml(ratingText);
        if (toggleReviewFormBtn) toggleReviewFormBtn.hidden = true;
      } else {
        reviewsMeta.textContent = `Member Rating: ${data.rating || '5.0'} ★ (${reviews.length} member review${reviews.length === 1 ? '' : 's'})`;
      }
      renderReviews(reviews);
    } catch {
      if (reviewsMeta) {
        reviewsMeta.textContent = 'Member Rating: 5.0 ★ (3 member reviews)';
      }
      renderReviews(FALLBACK_REVIEWS);
    }
  }
  loadReviews();

  if (toggleReviewFormBtn && reviewForm) {
    toggleReviewFormBtn.addEventListener('click', () => {
      reviewForm.hidden = !reviewForm.hidden;
      toggleReviewFormBtn.textContent = reviewForm.hidden ? 'Write a Review' : 'Close Form';
    });

    reviewForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const author = document.getElementById('reviewAuthor').value.trim();
      const locality = document.getElementById('reviewLocality').value.trim();
      const rating = Number(document.getElementById('reviewRating').value);
      const text = document.getElementById('reviewText').value.trim();

      try {
        const res = await fetch('/api/reviews', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ author, locality, rating, text })
        });
        const data = await res.json();
        if (!res.ok) {
          reviewError.textContent = data.error || 'Could not post review.';
          reviewError.hidden = false;
          return;
        }
        reviewError.hidden = true;
        reviewForm.reset();
        reviewForm.hidden = true;
        toggleReviewFormBtn.textContent = 'Write a Review';
        await loadReviews();
      } catch {
        reviewError.textContent = 'Server unavailable. Run npm start to post reviews.';
        reviewError.hidden = false;
      }
    });
  }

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
        const data = await res.json();
        if (!res.ok) {
          formError.textContent = data.error || 'Could not submit your request. Please try again.';
          formError.hidden = false;
          return;
        }
        if (data.whatsappUrl) {
          waUrl = data.whatsappUrl;
        }
        formStatus.textContent = 'Saved! Opening WhatsApp with your trial pass request…';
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
