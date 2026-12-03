const requestsKey = 'dbn-tax-demo:requests';
const checklistKey = 'dbn-tax-demo:checklist';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const uploadMessage = 'Demo only — no files are uploaded or stored.';

function readList(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

const bookingForm = document.querySelector('#consultation');
const bookingConfirmation = document.querySelector('#booking-confirmation');
const bookingError = document.querySelector('#booking-error');
const requestList = document.querySelector('#requests-list');
const fieldLabels = {
  name: 'Name',
  email: 'Email',
  phone: 'Phone',
  office: 'Office',
  service: 'Service',
  message: 'Message',
};

function fillDetails(list, request) {
  list.replaceChildren();
  for (const [field, label] of Object.entries(fieldLabels)) {
    if (!request[field]) continue;
    const term = document.createElement('dt');
    const value = document.createElement('dd');
    term.textContent = label;
    value.textContent = request[field];
    list.append(term, value);
  }
}

function renderRequests() {
  const requests = readList(requestsKey).filter(request => request && typeof request === 'object');
  requestList.replaceChildren();
  if (!requests.length) {
    const empty = document.createElement('p');
    empty.textContent = 'No demo requests yet.';
    requestList.append(empty);
  }
  for (const request of requests) {
    const entry = document.createElement('article');
    entry.className = 'request-item';
    const details = document.createElement('dl');
    fillDetails(details, request);
    entry.append(details);
    requestList.append(entry);
  }
}

bookingForm?.addEventListener('submit', event => {
  event.preventDefault();
  const request = Object.fromEntries(
    Array.from(new FormData(bookingForm), ([key, value]) => [key, value.trim()]),
  );
  bookingError.hidden = true;
  if (Object.keys(fieldLabels).some(key => key !== 'message' && !request[key])) {
    bookingError.textContent = 'Please complete all required fields.';
    bookingError.hidden = false;
    return;
  }

  try {
    localStorage.setItem(requestsKey, JSON.stringify([request, ...readList(requestsKey)]));
  } catch {
    bookingError.textContent = 'This browser could not save the demo request. Check whether browser storage is available and try again.';
    bookingError.hidden = false;
    return;
  }

  fillDetails(document.querySelector('#booking-details'), request);
  bookingConfirmation.hidden = false;
  bookingConfirmation.focus();
  bookingForm.reset();
});

const checklist = document.querySelector('#checklist');
const checkboxes = [...(checklist?.querySelectorAll('input[type="checkbox"]') ?? [])];
function updateChecklist() {
  const checked = checkboxes.filter(box => box.checked).map(box => box.value);
  const count = checked.length;
  if (checklist) {
    document.querySelector('#check-count').textContent = `${count} of ${checkboxes.length} ready`;
    document.querySelector('#check-progress').value = count;
  }
  return checked;
}

if (checklist) {
  const saved = readList(checklistKey);
  checkboxes.forEach(box => { box.checked = saved.includes(box.value); });
  updateChecklist();
  checklist.addEventListener('change', () => {
    const checked = updateChecklist();
    try {
      localStorage.setItem(checklistKey, JSON.stringify(checked));
    } catch {
      // The checklist still works for the current page when storage is unavailable.
    }
  });
}

const estimator = document.querySelector('#estimator');
const estimateResult = document.querySelector('#estimate-result');
if (estimator) {
  const entityQuestion = document.querySelector('#entity-question');
  const entity = estimator.elements.entity;
  const syncEntityQuestion = () => {
    const isBusiness = estimator.elements.returnType.value === 'business';
    entityQuestion.hidden = !isBusiness;
    entity.disabled = !isBusiness;
    entity.required = isBusiness;
    if (!isBusiness) entity.value = '';
  };
  syncEntityQuestion();

  estimator.addEventListener('change', () => {
    syncEntityQuestion();
    estimateResult.hidden = true;
  });
  estimator.addEventListener('submit', event => {
    event.preventDefault();
    const input = new FormData(estimator);
    const business = input.get('returnType') === 'business';
    const multiState = input.get('states') === 'multiple';
    const income = input.get('income');
    const entityType = input.get('entity');
    const separateBusiness = business && entityType !== 'sole';
    const complexity = Number(business) + Number(separateBusiness) + Number(multiState)
      + (income === 'rental' ? 2 : Number(income === '1099'));
    document.querySelector('#estimate-band').textContent =
      complexity >= 2 ? 'Complex' : complexity === 1 ? 'Standard' : 'Simple';

    const factors = [multiState ? 'multiple states to file in' : 'one state to file in'];
    factors.push({ w2: 'W-2 income only', 1099: 'income reported on 1099s', rental: 'rental or business income' }[income]);
    if (business) {
      factors.push(entityType === 'unsure'
        ? 'your business entity classification, which we can help clarify'
        : `your ${entity.selectedOptions[0].textContent} classification`);
    }
    document.querySelector('#estimate-factors').textContent =
      `Your quote depends on ${new Intl.ListFormat('en').format(factors)}.`;
    estimateResult.hidden = false;
    estimateResult.focus();
  });
}

const hub = document.querySelector('#client-hub');
const fileInput = document.querySelector('#sample-file');
const uploadStatus = document.querySelector('#upload-status');
fileInput.addEventListener('change', () => {
  if (!fileInput.files.length) return;
  uploadStatus.textContent = `✓ Sample file selected. ${uploadMessage}`;
  fileInput.value = '';
});
hub.addEventListener('close', () => { uploadStatus.textContent = uploadMessage; });

const resetButton = document.querySelector('#reset-demo');
resetButton.addEventListener('click', () => {
  if (!window.confirm('Clear the saved demo requests and checklist progress in this browser?')) return;
  try {
    localStorage.removeItem(requestsKey);
    localStorage.removeItem(checklistKey);
  } catch {
    requestList.textContent = 'Browser storage is unavailable.';
    return;
  }
  checkboxes.forEach(box => { box.checked = false; });
  updateChecklist();
  bookingForm?.reset();
  if (bookingConfirmation) {
    bookingConfirmation.hidden = true;
    document.querySelector('#booking-details').replaceChildren();
    bookingError.hidden = true;
  }
  if (estimator) {
    estimator.reset();
    estimator.dispatchEvent(new Event('change'));
  }
  renderRequests();
});

const mobileMenu = document.querySelector('.nav-toggle');
const servicesMenu = document.querySelector('.services-menu');
document.addEventListener('click', event => {
  const button = event.target.closest('[data-dialog]');
  if (button) {
    if (button.dataset.dialog === 'demo-requests') renderRequests();
    document.getElementById(button.dataset.dialog).showModal();
  }
  if (!event.target.closest('.nav-row') || event.target.closest('nav a')) {
    mobileMenu.open = false;
  }
  if (!event.target.closest('.services-menu') || event.target.closest('.submenu a')) {
    servicesMenu.open = false;
  }
  if (event.target.closest('.button, [data-dialog], a[href^="tel:"]') && !reducedMotion.matches) {
    navigator.vibrate?.(12);
  }
});
document.querySelector('.nav-row').addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const menu = [servicesMenu, mobileMenu].find(details => details.open);
  if (menu) {
    menu.open = false;
    menu.querySelector('summary').focus();
  }
});
mobileMenu.addEventListener('toggle', () => {
  if (!mobileMenu.open) servicesMenu.open = false;
});

if (!reducedMotion.matches && 'IntersectionObserver' in window) {
  const counters = new IntersectionObserver((entries, observer) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      const count = Number(target.dataset.count);
      const start = performance.now();
      const tick = now => {
        const progress = Math.min((now - start) / 650, 1);
        target.textContent = Math.round(count * progress);
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      observer.unobserve(target);
    }
  }, { threshold: .45 });
  document.querySelectorAll('[data-count]').forEach(counter => counters.observe(counter));

}

if ('IntersectionObserver' in window) {
  const driftItems = document.querySelectorAll(
    '.photo-copy, .quiz-layout > div:first-child, .story-split > div, .tile, .testimonial, .person, .offices article, .review-card',
  );
  const photoFrames = [...document.querySelectorAll('[data-parallax]')];
  const activeItems = new Set();
  let animationFrame = 0;

  function updateScrollMotion() {
    animationFrame = 0;
    if (reducedMotion.matches) return;

    const viewportHeight = window.innerHeight;
    for (const item of activeItems) {
      const top = item.getBoundingClientRect().top - Number(item.dataset.driftOffset || 0);
      const offset = 44 * Math.min(1, Math.max(0, (top / viewportHeight - .48) / .52));
      item.dataset.driftOffset = offset;
      item.style.setProperty('--drift', `${offset}px`);
    }
    for (const frame of photoFrames) {
      const { top, height } = frame.getBoundingClientRect();
      const distance = (viewportHeight - height) / 2 - top;
      const limit = height * .21;
      const offset = Math.min(limit, Math.max(-limit, distance * .3));
      frame.style.setProperty('--photo-offset', `${offset}px`);
    }
  }

  function requestMotionFrame() {
    if (!reducedMotion.matches && !animationFrame) {
      animationFrame = requestAnimationFrame(updateScrollMotion);
    }
  }

  const visibility = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) {
        activeItems.add(target);
        target.classList.remove('reveal-pending');
      } else {
        activeItems.delete(target);
      }
    }
    requestMotionFrame();
  }, { rootMargin: '0px 0px 100px' });

  if (!reducedMotion.matches) {
    for (const item of driftItems) {
      item.classList.add('scroll-drift');
      const group = item.closest('.grid');
      if (item.getBoundingClientRect().top >= window.innerHeight) {
        const index = group ? Array.from(group.children).indexOf(item) : 0;
        item.style.setProperty('--reveal-delay', `${Math.max(0, index % 4) * 65}ms`);
        item.classList.add('reveal-ready', 'reveal-pending');
        item.addEventListener('focusin', () => item.classList.remove('reveal-pending'), { once: true });
      }
      visibility.observe(item);
    }
    window.addEventListener('scroll', requestMotionFrame, { passive: true });
    window.addEventListener('resize', requestMotionFrame);
    reducedMotion.addEventListener('change', () => {
      if (reducedMotion.matches) {
        for (const frame of photoFrames) frame.style.removeProperty('--photo-offset');
      } else {
        requestMotionFrame();
      }
    });
    requestMotionFrame();
  }
}
