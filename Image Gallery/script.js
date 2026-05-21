/* ═══════════════════════════════════════════════════════════════
   script.js  —  LUMINA Image Gallery
   Sections:
     1. Element References
     2. State Variables
     3. Filter Logic
     4. Lightbox — Open / Close
     5. Lightbox — Update Image
     6. Lightbox — Dot Navigation Strip
     7. Lightbox — Navigate (prev / next)
     8. Event Listeners
     9. Touch / Swipe Support
    10. Page Load — Stagger Animation
═══════════════════════════════════════════════════════════════ */


/* ─────────────────────────────────────────
   1. ELEMENT REFERENCES
   Grab every DOM node we'll need up front.
───────────────────────────────────────── */
const gallery       = document.getElementById('gallery');
const lightbox      = document.getElementById('lightbox');
const lbImg         = document.getElementById('lbImg');
const lbTitle       = document.getElementById('lbTitle');
const lbCat         = document.getElementById('lbCat');
const lbDesc        = document.getElementById('lbDesc');
const lbCurrent     = document.getElementById('lbCurrent');
const lbTotal       = document.getElementById('lbTotal');
const lbProgress    = document.getElementById('lbProgress');
const lbClose       = document.getElementById('lbClose');
const lbPrev        = document.getElementById('lbPrev');
const lbNext        = document.getElementById('lbNext');
const lbBackdrop    = document.getElementById('lbBackdrop');
const emptyState    = document.getElementById('emptyState');
const visibleCount  = document.getElementById('visibleCount');
const filterButtons = document.querySelectorAll('.filter-btn');


/* ─────────────────────────────────────────
   2. STATE VARIABLES
   currentIndex — which image is open in the lightbox
   activeItems  — the currently visible (non-hidden) cards
───────────────────────────────────────── */
let currentIndex = 0;
let activeItems  = [];


/* ─────────────────────────────────────────
   3. FILTER LOGIC
   When a category button is clicked:
     • Mark it .active (CSS handles the gold fill)
     • Show/hide .gallery-item cards by data-cat
     • Re-trigger the fadeUp animation on shown cards
     • Update the visible count in the footer
───────────────────────────────────────── */
filterButtons.forEach(btn => {
  btn.addEventListener('click', () => {

    // Remove .active from all, add to clicked
    filterButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    const filter = btn.dataset.filter;   // e.g. "nature" or "all"
    const allItems = getAllItems();
    let count = 0;

    allItems.forEach(item => {
      const matches = (filter === 'all') || (item.dataset.cat === filter);

      if (matches) {
        // Show item and re-play its entrance animation
        item.classList.remove('hidden');

        // Reset animation so it plays again
        item.style.animationDelay = (count * 0.06) + 's';
        item.style.animation = 'none';

        // Force a reflow so the browser registers the reset
        void item.offsetWidth;

        item.style.animation = '';
        item.style.animationDelay = (count * 0.06) + 's';

        count++;
      } else {
        // Hide item (display:none via CSS .hidden)
        item.classList.add('hidden');
      }
    });

    // Show/hide "no results" message
    emptyState.classList.toggle('show', count === 0);

    // Update footer count
    visibleCount.textContent = count;
  });
});


/* ─────────────────────────────────────────
   4. LIGHTBOX — OPEN / CLOSE
───────────────────────────────────────── */

/**
 * openLightbox(index)
 * Builds the list of currently visible cards,
 * sets currentIndex, renders the image, and
 * makes the overlay visible.
 */
function openLightbox(index) {
  activeItems  = getVisibleItems();
  currentIndex = index;

  updateLightbox();
  buildDots();

  lightbox.classList.add('open');
  document.body.style.overflow = 'hidden'; // prevent background scroll
}

/**
 * closeLightbox()
 * Hides the lightbox and re-enables page scroll.
 */
function closeLightbox() {
  lightbox.classList.remove('open');
  document.body.style.overflow = '';
}


/* ─────────────────────────────────────────
   5. LIGHTBOX — UPDATE IMAGE
   Fades the current image out, swaps the src,
   then fades it back in.
───────────────────────────────────────── */

/**
 * updateLightbox()
 * Reads data from the active gallery card and
 * populates all lightbox text + image fields.
 */
function updateLightbox() {
  const item = activeItems[currentIndex];
  if (!item) return;

  const thumbImg = item.querySelector('img');

  // Step 1: add .switching → triggers CSS fade + shrink
  lbImg.classList.add('switching');

  // Step 2: after 200ms swap content (the transition is 0.25s)
  setTimeout(() => {
    // Use a higher-res version of the same Unsplash image
    lbImg.src = thumbImg.src.replace('w=600', 'w=1200');
    lbImg.alt = thumbImg.alt;

    lbTitle.textContent   = item.dataset.title;
    lbCat.textContent     = item.dataset.cat;
    lbDesc.textContent    = item.dataset.desc;
    lbCurrent.textContent = currentIndex + 1;
    lbTotal.textContent   = activeItems.length;

    // Step 3: remove .switching → image fades back in
    lbImg.classList.remove('switching');

    // Sync the dot strip
    updateDots();
  }, 200);
}


/* ─────────────────────────────────────────
   6. LIGHTBOX — DOT NAVIGATION STRIP
   A row of thin bars at the bottom.
   The active one is wider and gold-coloured.
───────────────────────────────────────── */

/**
 * buildDots()
 * Clears and rebuilds the dot strip based on
 * how many images are currently active.
 */
function buildDots() {
  lbProgress.innerHTML = '';

  activeItems.forEach((_, i) => {
    const dot = document.createElement('div');
    dot.className = 'lb-dot' + (i === currentIndex ? ' active' : '');

    // Clicking a dot jumps directly to that image
    dot.addEventListener('click', () => {
      currentIndex = i;
      updateLightbox();
    });

    lbProgress.appendChild(dot);
  });
}

/**
 * updateDots()
 * Moves the .active class to the current dot
 * without rebuilding the whole strip.
 */
function updateDots() {
  [...lbProgress.children].forEach((dot, i) => {
    dot.classList.toggle('active', i === currentIndex);
  });
}


/* ─────────────────────────────────────────
   7. LIGHTBOX — NAVIGATE (PREV / NEXT)
   Wraps around at both ends (circular).
───────────────────────────────────────── */

/**
 * navigate(direction)
 * direction: +1 for next, -1 for previous
 */
function navigate(direction) {
  currentIndex =
    (currentIndex + direction + activeItems.length) % activeItems.length;

  updateLightbox();
}


/* ─────────────────────────────────────────
   8. EVENT LISTENERS
───────────────────────────────────────── */

// ── Gallery: open lightbox when a card is clicked ──
gallery.addEventListener('click', e => {
  const item = e.target.closest('.gallery-item');
  if (!item) return;

  const visible = getVisibleItems();
  const index   = visible.indexOf(item);

  if (index !== -1) {
    openLightbox(index);
  }
});

// ── Lightbox controls ──
lbClose.addEventListener('click',   closeLightbox);
lbBackdrop.addEventListener('click', closeLightbox);
lbPrev.addEventListener('click',    () => navigate(-1));
lbNext.addEventListener('click',    () => navigate(+1));

// ── Keyboard shortcuts ──
document.addEventListener('keydown', e => {
  if (!lightbox.classList.contains('open')) return;

  if (e.key === 'Escape')      closeLightbox();
  if (e.key === 'ArrowLeft')   navigate(-1);
  if (e.key === 'ArrowRight')  navigate(+1);
});


/* ─────────────────────────────────────────
   9. TOUCH / SWIPE SUPPORT
   Detects a horizontal swipe inside the
   lightbox and navigates accordingly.
───────────────────────────────────────── */
let touchStartX = 0;

lightbox.addEventListener('touchstart', e => {
  touchStartX = e.touches[0].clientX;
}, { passive: true });

lightbox.addEventListener('touchend', e => {
  const diff = touchStartX - e.changedTouches[0].clientX;

  // Only trigger if swipe is long enough (>50px)
  if (Math.abs(diff) > 50) {
    navigate(diff > 0 ? +1 : -1);  // swipe left → next, right → prev
  }
});


/* ─────────────────────────────────────────
   10. PAGE LOAD — STAGGER ANIMATION
   Each card gets a slightly later animation-
   delay so they cascade in like a wave.
───────────────────────────────────────── */
getAllItems().forEach((item, i) => {
  item.style.animationDelay = (i * 0.06) + 's';
});

// Initialise footer count
visibleCount.textContent = getAllItems().length;


/* ─────────────────────────────────────────
   UTILITY HELPERS
───────────────────────────────────────── */

/** Returns ALL gallery cards (visible or hidden). */
function getAllItems() {
  return [...gallery.querySelectorAll('.gallery-item')];
}

/** Returns only the currently visible (non-hidden) cards. */
function getVisibleItems() {
  return getAllItems().filter(item => !item.classList.contains('hidden'));
}
