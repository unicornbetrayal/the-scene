// Feedback: the public "Send feedback" form, and the list editors read on the Admin page.
// Who can send and read feedback is enforced by the database rules in sql/add-feedback.sql.

// ---- Send feedback ----

function showFeedbackForm() {
  $('#feedback-offline').hidden = Boolean(db);
  $('#feedback-form').hidden = !db;
}

$('#feedback-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const message = $('#feedback-form-message');
  const text = $('#feedback-message').value.trim();
  const contact = $('#feedback-contact').value.trim();

  if (!text) {
    showMessage(message, 'Write a message first.');
    return;
  }

  // Bots fill in every field, including this hidden one. People never see it.
  if ($('#feedback-website').value) {
    $('#feedback-form').reset();
    showMessage(message, 'Thanks! Your feedback was sent.');
    return;
  }

  const button = $('#feedback-submit');
  button.disabled = true;
  button.textContent = 'Sending…';

  const { error } = await db.from('feedback').insert({ message: text, contact: contact || null });

  button.disabled = false;
  button.textContent = 'Send';

  if (error) {
    console.error(error);
    showMessage(message, 'Couldn’t send it: ' + errorText(error));
    return;
  }

  $('#feedback-form').reset();
  showMessage(message, 'Thanks! Your feedback was sent.');
});

// ---- Read feedback (Admin) ----

function formatFeedbackTime(timestamp) {
  return new Date(timestamp).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit'
  });
}

async function renderFeedbackList() {
  if (!db) return;

  const list = $('#feedback-list');
  list.innerHTML = '<p class="empty">Loading…</p>';

  const { data, error } = await db
    .from('feedback')
    .select('id, message, contact, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    console.error(error);
    list.innerHTML = '';
    showMessage($('#feedback-admin-message'), /does not exist|schema cache/i.test(error.message)
      ? 'Run sql/add-feedback.sql in Supabase to turn on feedback.'
      : 'Couldn’t load feedback: ' + errorText(error));
    return;
  }

  if (data.length === 0) {
    list.innerHTML = '<p class="empty">No feedback yet.</p>';
    return;
  }

  list.innerHTML = data.map((item) => `
    <div class="admin-row feedback-row" data-id="${Number(item.id)}">
      <div>
        <small>${escapeHtml(formatFeedbackTime(item.created_at))}${item.contact ? ' · ' + escapeHtml(item.contact) : ''}</small>
        <p>${escapeHtml(item.message)}</p>
      </div>
      <div class="row-actions">
        <button type="button" class="danger" data-action="ask">Remove</button>
      </div>
    </div>`).join('');
}

async function removeFeedback(id) {
  const { error } = await db.from('feedback').delete().eq('id', id);
  if (error) {
    console.error(error);
    showMessage($('#feedback-admin-message'), 'Couldn’t remove it: ' + errorText(error));
  }
  await renderFeedbackList();
}

$('#feedback-list').addEventListener('click', (e) => {
  const button = e.target.closest('button');
  const row = e.target.closest('.admin-row');
  if (!button || !row) return;

  const actions = row.querySelector('.row-actions');
  const action = button.dataset.action;

  if (action === 'ask') {
    actions.innerHTML = `
      <button type="button" class="primary" data-action="confirm">Yes, remove</button>
      <button type="button" data-action="cancel">Cancel</button>`;
  } else if (action === 'cancel') {
    actions.innerHTML = '<button type="button" class="danger" data-action="ask">Remove</button>';
  } else if (action === 'confirm') {
    button.disabled = true;
    button.textContent = 'Removing…';
    removeFeedback(Number(row.dataset.id));
  }
});
