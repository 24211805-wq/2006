// FCSIT MentorHub — Interactive Prototype Logic (Group FIVESIGHT, OCC 04)
(() => {
  const STORAGE_KEY = 'fcsit_mentorhub_state_v1';

  const DEFAULT_SLOTS = [
    {
      id: 'MH-101',
      mentor: 'Dr. Nurul Huda',
      initials: 'NH',
      role: 'Lecturer',
      course: 'WIA2006',
      topic: 'Systems Analysis, Modelling & Design (DFD/ERD Review)',
      date: '2027-01-06',
      time: '10:00 – 10:45',
      mode: 'Physical',
      location: 'Block A, Room 2.18',
      status: 'Open'
    },
    {
      id: 'MH-102',
      mentor: 'Daniel Tan',
      initials: 'DT',
      role: 'Peer Tutor',
      course: 'WIA1002',
      topic: 'Data Structures — Trees, Heaps & Recursion Lab',
      date: '2027-01-06',
      time: '14:00 – 14:45',
      mode: 'Online',
      location: 'Microsoft Teams (Link after booking)',
      status: 'Open'
    },
    {
      id: 'MH-103',
      mentor: 'Assoc. Prof. Razak',
      initials: 'AR',
      role: 'Lecturer',
      course: 'WIA2005',
      topic: 'Algorithm Design & Analysis Consultation',
      date: '2027-01-07',
      time: '11:00 – 11:45',
      mode: 'Physical',
      location: 'Block B, Lecturer Office 3.04',
      status: 'Open'
    },
    {
      id: 'MH-104',
      mentor: 'Aisyah Rahman',
      initials: 'AR',
      role: 'Peer Tutor',
      course: 'WIX1002',
      topic: 'Fundamentals of Programming — Java Debugging',
      date: '2027-01-07',
      time: '16:00 – 16:45',
      mode: 'Online',
      location: 'Google Meet (Link after booking)',
      status: 'Open'
    },
    {
      id: 'MH-105',
      mentor: 'Kevin Lim',
      initials: 'KL',
      role: 'Peer Tutor',
      course: 'WIA2003',
      topic: 'Probability & Statistics — Exam Revision Clinic',
      date: '2027-01-08',
      time: '09:30 – 10:15',
      mode: 'Physical',
      location: 'FCSIT Study Pod 2',
      status: 'Open'
    },
    {
      id: 'MH-106',
      mentor: 'Dr. Farah Nadia',
      initials: 'FN',
      role: 'Lecturer',
      course: 'WIA2004',
      topic: 'Operating Systems — Process Scheduling Q&A',
      date: '2027-01-08',
      time: '15:00 – 15:45',
      mode: 'Online',
      location: 'Microsoft Teams (Link after booking)',
      status: 'Open'
    }
  ];

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.slots) && Array.isArray(parsed.bookings)) return parsed;
      }
    } catch (_) {}
    return { slots: structuredClone(DEFAULT_SLOTS), bookings: [] };
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  const state = loadState();
  let activeSlotId = null;

  // DOM helpers
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => [...document.querySelectorAll(sel)];

  function showToast(msg) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    $('#toastWrap').appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'all 200ms ease';
      setTimeout(() => el.remove(), 220);
    }, 3000);
  }

  function switchView(viewName, shouldScroll = true) {
    $$('.nav-tab').forEach((btn) => btn.classList.toggle('is-active', btn.dataset.view === viewName));
    $$('.view-panel').forEach((panel) => panel.classList.toggle('is-active', panel.id === `view-${viewName}`));
    if (shouldScroll) {
      const target = $('#catalogue');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function formatDate(iso) {
    if (!iso) return '';
    const d = new Date(iso + 'T00:00:00');
    return d.toLocaleDateString('en-MY', { weekday: 'short', day: 'numeric', month: 'short' });
  }

  function initialsOf(name) {
    return name.replace(/^(Dr\.|Assoc\.|Prof\.|Mr\.|Ms\.)\s*/gi, '')
      .split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'MH';
  }

  function renderStats() {
    const openCount = state.slots.filter((s) => s.status === 'Open').length;
    const mentorCount = new Set(state.slots.map((s) => s.mentor)).size;
    $('#statOpen').textContent = openCount;
    $('#statMentors').textContent = mentorCount;
    $('#statBooked').textContent = state.bookings.length;
    $('#bookingBadge').textContent = state.bookings.length;
  }

  function renderHeroPreview() {
    const open = state.slots.filter((s) => s.status === 'Open').slice(0, 3);
    const wrap = $('#heroPreviewList');
    if (!open.length) {
      wrap.innerHTML = `<div class="mini-slot"><div><strong>All slots currently booked</strong><small>Publish a new slot in Mentor Console.</small></div></div>`;
      return;
    }
    wrap.innerHTML = open.map((s) => `
      <div class="mini-slot">
        <div>
          <strong>${s.course} · ${s.mentor}</strong>
          <small>${formatDate(s.date)} · ${s.time} · ${s.mode}</small>
        </div>
        <button class="btn btn-primary" style="padding:6px 12px; font-size:0.78rem;" data-book-id="${s.id}">Book</button>
      </div>
    `).join('');
  }

  function getFilteredSlots() {
    const q = $('#searchInput').value.trim().toLowerCase();
    const role = $('#roleFilter').value;
    const mode = $('#modeFilter').value;
    return state.slots.filter((s) => {
      if (role !== 'all' && s.role !== role) return false;
      if (mode !== 'all' && s.mode !== mode) return false;
      if (q) {
        const hay = `${s.course} ${s.topic} ${s.mentor} ${s.location}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderSlots() {
    const list = getFilteredSlots();
    const grid = $('#slotsGrid');
    if (!list.length) {
      grid.innerHTML = `<div class="empty" style="grid-column:1/-1;"><strong>No matching consultation slots found.</strong><p style="margin:6px 0 0;">Try clearing your search or switching filters.</p></div>`;
      return;
    }

    grid.innerHTML = list.map((s) => {
      const isBooked = s.status === 'Booked';
      const isLec = s.role === 'Lecturer';
      return `
        <article class="card ${isBooked ? 'is-booked' : ''}">
          <div class="card-top">
            <span class="code-pill">${s.course}</span>
            <span class="status-pill ${isBooked ? 'status-booked' : 'status-open'}">${s.status}</span>
          </div>

          <div class="mentor-row">
            <div class="avatar ${isLec ? 'is-lecturer' : ''}">${s.initials}</div>
            <div>
              <h3 class="mentor-name">${s.mentor}</h3>
              <span class="mentor-role ${isLec ? 'role-lecturer' : 'role-tutor'}">${s.role}</span>
            </div>
          </div>

          <p class="course-title">${s.topic}</p>

          <div class="meta-list">
            <div class="meta-item">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
              <span>${formatDate(s.date)} · ${s.time}</span>
            </div>
            <div class="meta-item">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
              <span>${s.mode} · ${s.location}</span>
            </div>
          </div>

          <button class="btn btn-primary" data-book-id="${s.id}" ${isBooked ? 'disabled' : ''}>
            ${isBooked ? 'Slot Reserved' : 'Reserve This Slot'}
          </button>
        </article>
      `;
    }).join('');
  }

  function renderBookings() {
    const wrap = $('#bookingsList');
    if (!state.bookings.length) {
      wrap.innerHTML = `<div class="empty"><strong>You have no booked sessions yet.</strong><p style="margin:6px 0 0;">Head to Browse Slots to reserve a peer-tutoring or lecturer consultation.</p></div>`;
      return;
    }

    wrap.innerHTML = state.bookings.map((b) => `
      <div class="booking-item">
        <div style="flex:1;">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <span class="code-pill">${b.course}</span>
            <span class="status-pill status-open">Confirmed</span>
            <span style="font-size:0.78rem; color:var(--text-muted);">Ref: ${b.bookingRef}</span>
          </div>
          <h3>${b.mentor} (${b.role})</h3>
          <div style="font-size:0.86rem; color:var(--text-secondary);">
            ${formatDate(b.date)} · ${b.time} · ${b.mode} — ${b.location}
          </div>
          <div class="booking-query">
            <strong>Student:</strong> ${b.studentName} (${b.studentMatric})<br/>
            <strong>Query:</strong> ${b.query}
            ${b.attachment ? `<br/><strong>Attachment:</strong> ${b.attachment}` : ''}
          </div>
        </div>
        <button class="btn btn-danger-outline" data-cancel-ref="${b.bookingRef}">Cancel Booking</button>
      </div>
    `).join('');
  }

  function renderAll() {
    renderStats();
    renderHeroPreview();
    renderSlots();
    renderBookings();
  }

  function openBookingModal(slotId) {
    const slot = state.slots.find((s) => s.id === slotId);
    if (!slot || slot.status !== 'Open') return;
    activeSlotId = slot.id;
    $('#modalSummary').innerHTML = `
      <strong>${slot.course} — ${slot.mentor} (${slot.role})</strong><br/>
      ${formatDate(slot.date)} · ${slot.time}<br/>
      ${slot.mode} · ${slot.location}
    `;
    $('#bookingForm').reset();
    $('#bookingModal').classList.add('is-open');
  }

  function closeBookingModal() {
    activeSlotId = null;
    $('#bookingModal').classList.remove('is-open');
  }

  // Events
  $$('.nav-tab').forEach((btn) => btn.addEventListener('click', () => switchView(btn.dataset.view, true)));
  $('#brandHome').addEventListener('click', () => switchView('browse', false));
  $('#heroPublishBtn').addEventListener('click', () => switchView('publish', true));
  $('#backToBrowseBtn').addEventListener('click', () => switchView('browse', true));

  ['#searchInput', '#roleFilter', '#modeFilter'].forEach((id) => {
    $(id).addEventListener('input', renderSlots);
    $(id).addEventListener('change', renderSlots);
  });

  $('#resetFiltersBtn').addEventListener('click', () => {
    $('#searchInput').value = '';
    $('#roleFilter').value = 'all';
    $('#modeFilter').value = 'all';
    renderSlots();
  });

  document.addEventListener('click', (e) => {
    const bookBtn = e.target.closest('[data-book-id]');
    if (bookBtn) {
      openBookingModal(bookBtn.dataset.bookId);
      return;
    }
    const cancelBtn = e.target.closest('[data-cancel-ref]');
    if (cancelBtn) {
      const ref = cancelBtn.dataset.cancelRef;
      const idx = state.bookings.findIndex((b) => b.bookingRef === ref);
      if (idx !== -1) {
        const removed = state.bookings.splice(idx, 1)[0];
        const slot = state.slots.find((s) => s.id === removed.slotId);
        if (slot) slot.status = 'Open';
        saveState();
        renderAll();
        showToast(`Booking ${ref} cancelled. Slot is open again.`);
      }
    }
  });

  $('#closeModalBtn').addEventListener('click', closeBookingModal);
  $('#cancelModalBtn').addEventListener('click', closeBookingModal);
  $('#bookingModal').addEventListener('click', (e) => {
    if (e.target === $('#bookingModal')) closeBookingModal();
  });

  $('#bookingForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const slot = state.slots.find((s) => s.id === activeSlotId);
    if (!slot) return;
    const fileInput = $('#queryFile');
    const attachment = fileInput.files && fileInput.files[0] ? fileInput.files[0].name : '';
    const ref = 'BK-' + String(Math.floor(1000 + Math.random() * 9000));

    slot.status = 'Booked';
    state.bookings.unshift({
      bookingRef: ref,
      slotId: slot.id,
      course: slot.course,
      mentor: slot.mentor,
      role: slot.role,
      date: slot.date,
      time: slot.time,
      mode: slot.mode,
      location: slot.location,
      studentName: $('#studentName').value.trim(),
      studentMatric: $('#studentMatric').value.trim(),
      query: $('#studyQuery').value.trim(),
      attachment
    });

    saveState();
    closeBookingModal();
    renderAll();
    showToast(`Confirmed! Reference ${ref} added to My Bookings.`);
  });

  $('#publishForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const mentor = $('#pubName').value.trim();
    const newSlot = {
      id: 'MH-' + Math.floor(200 + Math.random() * 799),
      mentor,
      initials: initialsOf(mentor),
      role: $('#pubRole').value,
      course: $('#pubCourse').value.trim().toUpperCase(),
      topic: $('#pubCourseTitle').value.trim(),
      date: $('#pubDate').value,
      time: $('#pubTime').value.trim(),
      mode: $('#pubMode').value,
      location: $('#pubLocation').value.trim(),
      status: 'Open'
    };
    state.slots.unshift(newSlot);
    saveState();
    $('#publishForm').reset();
    renderAll();
    switchView('browse');
    showToast(`Published new slot for ${newSlot.course} (${newSlot.mentor}).`);
  });

  function populateDateOptions() {
    const sel = $('#pubDate');
    if (!sel) return;
    const options = [];
    const cur = new Date();
    cur.setHours(0, 0, 0, 0);
    while (options.length < 30) {
      const day = cur.getDay();
      if (day !== 0 && day !== 6) {
        const y = cur.getFullYear();
        const m = String(cur.getMonth() + 1).padStart(2, '0');
        const d = String(cur.getDate()).padStart(2, '0');
        const iso = `${y}-${m}-${d}`;
        const label = cur.toLocaleDateString('en-MY', {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        });
        options.push(`<option value="${iso}">${label}</option>`);
      }
      cur.setDate(cur.getDate() + 1);
    }
    sel.innerHTML = options.join('');
  }

  populateDateOptions();
  renderAll();
})();
