// Page navigation, tabs and start-up.
//
// Each view has its own address after the # so links and the back button work:
//   (nothing)               home page
//   #seattle-events         events list
//   #seattle-event-12       one event
//   #seattle-venues         venues map
//   #seattle-venue-3        one venue
//   #seattle-admin          admin: add event
//   #seattle-admin-remove   admin: edit or remove events
//   #seattle-admin-edit-12  admin: edit one event
//   #seattle-admin-venues   admin: venues
//   #seattle-admin-feedback admin: read feedback
//   #seattle-feedback       send feedback
//   #seattle-archive        past shows

function setMainTab(name) {
  const tabs = {
    events: [$('#tab-events'), $('#panel-events')],
    venues: [$('#tab-venues'), $('#panel-venues')]
  };

  for (const [tabName, [tab, panel]] of Object.entries(tabs)) {
    const selected = tabName === name;
    tab.setAttribute('aria-selected', selected);
    panel.hidden = !selected;
  }
}

function showPage() {
  const hash = location.hash.slice(1);
  const match = hash.match(/^seattle(?:-(events|venues|feedback|archive|admin(?:-(remove|venues|feedback|edit-\d+))?|event-(\d+)|venue-(\d+)))?$/);

  if (!match) {
    $('#home').hidden = false;
    $('#city-page').hidden = true;
    $('#city-select-home').value = '';
    updateScrollHint();
    return;
  }

  const [, section, adminTab, eventId, venueId] = match;
  const onAdmin = Boolean(section && section.startsWith('admin'));
  const onFeedback = section === 'feedback';
  const onArchive = section === 'archive';

  $('#home').hidden = true;
  $('#city-page').hidden = false;
  $('#city-select').value = 'seattle';
  fitCityBox();

  setMainTab(section === 'venues' || venueId ? 'venues' : 'events');
  $('#events-list-view').hidden = Boolean(eventId) || onAdmin || onFeedback || onArchive;
  $('#archive-view').hidden = !onArchive;
  $('#event-detail-view').hidden = !eventId;
  $('#venues-list-view').hidden = Boolean(venueId);
  $('#venue-detail-view').hidden = !venueId;
  $('#admin-view').hidden = !onAdmin;
  $('#feedback-view').hidden = !onFeedback;

  if (eventId) renderEventDetail(Number(eventId));
  if (venueId) renderVenueDetail(Number(venueId));
  if (onFeedback) showFeedbackForm();
  if (onArchive) renderArchive();
  if (onAdmin) {
    setAdminTab(adminTab || 'add');
    renderAdmin();
  }
  if (section === 'venues') showVenuesTab();

  window.scrollTo(0, 0);
  requestAnimationFrame(updateScrollHint);
}

// A dropdown is normally as wide as its longest option. This sizes the city box
// to the chosen city instead, in em so it scales with the text.
function fitCityBox() {
  const select = $('#city-select');
  const name = select.selectedOptions[0].textContent.trim().toUpperCase();
  const pen = document.createElement('canvas').getContext('2d');
  pen.font = '100px "Bebas Neue", Impact, sans-serif';
  select.style.setProperty('--city-width', `${pen.measureText(name).width / 100 + 0.05}em`);
}

function updateScrollHint() {
  const onCityPage = !$('#city-page').hidden;
  const spaceBelow = document.documentElement.scrollHeight - (window.scrollY + window.innerHeight);
  $('#scroll-hint').classList.toggle('hidden', !(onCityPage && spaceBelow > 24));
}

function goToCity(e) {
  const city = e.target.value;
  if (city) {
    location.hash = city;
  } else {
    location.hash = '';
    showPage();
  }
}

$('#city-select-home').addEventListener('change', goToCity);
$('#city-select').addEventListener('change', goToCity);

$('#tab-events').addEventListener('click', () => { location.hash = 'seattle-events'; });
$('#tab-venues').addEventListener('click', () => { location.hash = 'seattle-venues'; });
$('#detail-back').addEventListener('click', () => {
  const showingPast = $('#detail-back').textContent.includes('Past');
  location.hash = showingPast ? 'seattle-archive' : 'seattle-events';
});
$('#venue-back').addEventListener('click', () => { location.hash = 'seattle-venues'; });
$('#archive-back').addEventListener('click', () => { location.hash = 'seattle-events'; });
$('#feedback-back').addEventListener('click', () => { location.hash = 'seattle-events'; });
$('#admin-back').addEventListener('click', () => { location.hash = 'seattle-events'; });

$('.tabs').addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  const onEvents = $('#tab-events').getAttribute('aria-selected') === 'true';
  const next = onEvents ? 'venues' : 'events';
  location.hash = 'seattle-' + next;
  $('#tab-' + next).focus();
});

for (const form of document.querySelectorAll('.search')) {
  form.addEventListener('submit', (e) => e.preventDefault());
}

$('#scroll-down').addEventListener('click', () => {
  window.scrollBy({ top: window.innerHeight * 0.8, behavior: 'smooth' });
});

window.addEventListener('scroll', updateScrollHint, { passive: true });
const pageResizeWatcher = new ResizeObserver(updateScrollHint);
pageResizeWatcher.observe(document.body);

window.addEventListener('hashchange', showPage);

showPage();
refreshData().then(showPage);
document.fonts.load('100px "Bebas Neue"').then(fitCityBox);
