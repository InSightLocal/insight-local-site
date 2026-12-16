document.documentElement.classList.add('js');

const toggle = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');
const closeMenu = () => {
  navigation?.classList.remove('open');
  toggle?.setAttribute('aria-expanded', 'false');
};
toggle?.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', String(open));
  navigation?.classList.toggle('open', open);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && toggle?.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    toggle.focus();
  }
});
navigation?.addEventListener('click', event => {
  if (event.target.closest('a')) closeMenu();
});
const desktopMenu = window.matchMedia('(min-width: 901px)');
if (desktopMenu.addEventListener) {
  desktopMenu.addEventListener('change', event => { if (event.matches) closeMenu(); });
} else if (desktopMenu.addListener) {
  desktopMenu.addListener(event => { if (event.matches) closeMenu(); });
}

// Formulaire sans base de données : préparation du mail ou copie locale.
const form = document.getElementById('mission-form');
const status = document.getElementById('mission-status');
const preview = document.getElementById('mail-preview');
const previewText = document.getElementById('mail-preview-text');

// Garder la validation native sans JavaScript ; avec JavaScript, rendre les erreurs visibles et annoncées.
const errorSummary = document.getElementById('mission-errors');
const formFields = form ? Array.from(form.elements).filter(field => field.willValidate && field.labels?.length) : [];

if (form && errorSummary) {
  form.noValidate = true;
  form.addEventListener('input', ({ target }) => {
    if (formFields.includes(target) && target.validity.valid) clearFieldError(target);
    if (!formFields.some(field => field.hasAttribute('aria-invalid'))) errorSummary.textContent = '';
  });
}

function clearFieldError(field) {
  const errorId = field.id + '-error';
  document.getElementById(errorId)?.remove();
  field.removeAttribute('aria-invalid');
  const descriptions = (field.getAttribute('aria-describedby') || '').split(/\s+/).filter(id => id && id !== errorId);
  if (descriptions.length) field.setAttribute('aria-describedby', descriptions.join(' '));
  else field.removeAttribute('aria-describedby');
}

function validateMission() {
  if (!errorSummary) return form.reportValidity();
  if (status) status.textContent = '';
  let firstInvalid;
  for (const field of formFields) {
    clearFieldError(field);
    if (field.validity.valid) continue;
    firstInvalid ||= field;
    const error = document.createElement('span');
    error.id = field.id + '-error';
    error.className = 'mission-field-error';
    if (field.validity.valueMissing) {
      error.textContent = field.tagName === 'SELECT' ? 'Choisissez une option.' : 'Renseignez ce champ obligatoire.';
    } else if (field.validity.typeMismatch && field.type === 'email') {
      error.textContent = 'Saisissez une adresse e-mail valide, par exemple nom@exemple.fr.';
    } else if (field.validity.tooShort) {
      error.textContent = 'Saisissez au moins ' + field.minLength + ' caractères.';
    } else {
      error.textContent = 'Vérifiez la valeur saisie dans ce champ.';
    }
    field.after(error);
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', [field.getAttribute('aria-describedby'), error.id].filter(Boolean).join(' '));
  }
  if (!firstInvalid) {
    errorSummary.textContent = '';
    return true;
  }
  errorSummary.textContent = 'La demande n’a pas été préparée. Corrigez les champs signalés.';
  firstInvalid.focus({ preventScroll: true });
  (firstInvalid.closest('.field') || firstInvalid).scrollIntoView({ block: 'center', behavior: 'instant' });
  return false;
}

function makeMessage() {
  const data = new FormData(form);
  const value = key => String(data.get(key) || '').trim();
  const rows = [
    ['Nom', value('nom')],
    ['Adresse e-mail', value('email')],
    ['Entreprise', value('entreprise')],
    ['Téléphone', value('tel')],
    ['Type de mission', value('type')],
    ['Zone d’intervention', value('zone')],
    ['Échéance', value('echeance')],
    ['Description de la demande', value('message')]
  ];
  const subject = 'Demande de mission InSight Local — ' + value('type');
  const body = 'Bonjour,\n\nJe vous contacte pour une mission terrain.\n\n'
    + rows.map(([label, text]) => label + ' : ' + (text || 'Non précisé')).join('\n')
    + '\n\nCordialement,\n' + value('nom');
  return { subject, body };
}

form?.addEventListener('submit', event => {
  event.preventDefault();
  if (!validateMission()) return;
  const { subject, body } = makeMessage();
  if (status) status.textContent = 'Votre messagerie va s’ouvrir : le message ne partira que lorsque vous validerez son envoi.';
  window.location.href = 'mailto:insight.local@icloud.com?subject='
    + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
});

document.getElementById('copy-mission')?.addEventListener('click', async () => {
  if (!form || !validateMission()) return;
  const { subject, body } = makeMessage();
  const fullMessage = 'Destinataire : insight.local@icloud.com\nObjet : ' + subject + '\n\n' + body;
  if (preview && previewText) {
    preview.hidden = false;
    previewText.value = fullMessage;
  }
  try {
    if (!navigator.clipboard?.writeText) throw new Error('Presse-papiers indisponible');
    await navigator.clipboard.writeText(fullMessage);
    if (status) status.textContent = 'Demande copiée. Collez-la dans votre messagerie, puis envoyez-la.';
  } catch {
    previewText?.focus();
    previewText?.select();
    if (status) status.textContent = 'Le texte est affiché ci-dessous : copiez-le et envoyez-le depuis votre messagerie.';
  }
});

// Un en-tête ou le bandeau fixe ne doit pas recouvrir l’élément atteint au clavier.
document.addEventListener('focusin', ({ target }) => {
  if (!(target instanceof HTMLElement) || !target.matches(':focus-visible')) return;
  window.requestAnimationFrame(() => {
    if (document.activeElement !== target) return;
    const header = document.querySelector('body > header');
    const dock = document.querySelector('.contact-dock');
    if (target.closest('header, .contact-dock, .skip')) return;
    const rect = target.getBoundingClientRect();
    const top = header?.getBoundingClientRect().bottom || 0;
    const bottom = dock?.getBoundingClientRect().top || window.innerHeight;
    if (rect.top < top + 5 || rect.bottom > bottom - 5) {
      target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    }
  });
});
