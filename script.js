/* ==========================================================================
   ProfileMe — Vanilla JavaScript Application
   No React, jQuery, or external libraries required.

   Features implemented:
   1. Live profile preview updated on every edit
   2. Profile photo upload (click or drag-and-drop) with instant preview
   3. Animated form completion progress bar & section checkpoints
   4. Dynamic add/remove technical skills
   5. Live biography character counter (500-character limit)
   6. Client-side form validation with clear accessible error messages
   7. Automatic draft saving to LocalStorage
   8. Automatic draft restoration on page reload
   9. Unique profile ID generation on valid submission
   10. Success popup modal with copyable Profile ID
   11. Export/download profile data as a formatted JSON file
   12. Reset form button with custom confirmation dialog
   ========================================================================== */

'use strict';

/* --------------------------------------------------------------------------
   1. Configuration & Constants
   -------------------------------------------------------------------------- */
const STORAGE_KEY = 'profileme_saved_draft_v1';
const MAX_BIO_LENGTH = 500;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB raw upload limit
const PHOTO_MAX_DIMENSION = 420; // Resize for smooth preview & LocalStorage fit
const MIN_GRAD_YEAR = 1950;
const MAX_GRAD_YEAR = 2040;
const AUTOSAVE_DELAY_MS = 350;

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

/* --------------------------------------------------------------------------
   2. Application State
   -------------------------------------------------------------------------- */
const state = {
  skills: [],
  photoDataUrl: '',
  photoName: '',
  profileId: '',
  generatedAt: '',
  hasSubmitted: false,
  saveTimerId: null,
  lastFocusedElement: null,
};

/* --------------------------------------------------------------------------
   3. DOM Element References
   -------------------------------------------------------------------------- */
const form = document.getElementById('profile-form');

const fields = {
  photo: document.getElementById('profile-photo'),
  fullName: document.getElementById('full-name'),
  dob: document.getElementById('dob'),
  gender: document.getElementById('gender'),
  email: document.getElementById('email'),
  phone: document.getElementById('phone'),
  country: document.getElementById('country'),
  city: document.getElementById('city'),
  address: document.getElementById('address'),
  qualification: document.getElementById('qualification'),
  eduStatus: document.getElementById('edu-status'),
  institution: document.getElementById('institution'),
  major: document.getElementById('major'),
  gradYear: document.getElementById('grad-year'),
  achievements: document.getElementById('achievements'),
  occupation: document.getElementById('occupation'),
  experience: document.getElementById('experience'),
  languages: document.getElementById('languages'),
  careerInterests: document.getElementById('career-interests'),
  bio: document.getElementById('bio'),
  hobbies: document.getElementById('hobbies'),
  linkedin: document.getElementById('linkedin'),
  github: document.getElementById('github'),
  portfolio: document.getElementById('portfolio'),
};

const activityCheckboxes = Array.from(
  document.querySelectorAll('input[name="activities"]')
);
const contactMethodRadios = Array.from(
  document.querySelectorAll('input[name="preferredContact"]')
);

// Navigation & header controls
const navLinks = Array.from(document.querySelectorAll('.nav-link'));
const mobileMenuBtn = document.getElementById('mobile-menu-btn');
const mobileNavDrawer = document.getElementById('mobile-nav-drawer');
const mobileNavLinks = Array.from(document.querySelectorAll('.mobile-nav-link'));
const headerStartBtn = document.getElementById('header-start-btn');

// Progress indicator elements
const progressPercentEl = document.getElementById('progress-percent');
const progressFillEl = document.getElementById('progress-fill');
const progressBarRoleEl = document.getElementById('progress-bar-role');
const progressCountEl = document.getElementById('progress-count');
const saveStatusEl = document.getElementById('save-status');
const stepLinks = {
  personal: document.querySelector('[data-step="personal"]'),
  education: document.querySelector('[data-step="education"]'),
  professional: document.querySelector('[data-step="professional"]'),
  about: document.querySelector('[data-step="about"]'),
  contact: document.querySelector('[data-step="contact"]'),
};

// Photo upload elements
const photoDropzone = document.getElementById('photo-dropzone');
const formPhotoThumb = document.getElementById('form-photo-thumb');
const formPhotoPlaceholder = document.getElementById('form-photo-placeholder');
const photoStatusText = document.getElementById('photo-status-text');
const removePhotoBtn = document.getElementById('remove-photo-btn');
const photoErrorEl = document.getElementById('error-profile-photo');

// Skills elements
const skillInput = document.getElementById('skill-input');
const addSkillBtn = document.getElementById('add-skill-btn');
const skillsListEl = document.getElementById('skills-list');
const skillsEmptyEl = document.getElementById('skills-empty');
const skillFeedbackEl = document.getElementById('skill-feedback');

// Bio counter
const bioCounterEl = document.getElementById('bio-counter');

// Form error summary & action buttons
const formErrorSummary = document.getElementById('form-error-summary');
const formErrorSummaryText = document.getElementById('form-error-summary-text');
const resetFormBtn = document.getElementById('reset-form-btn');
const downloadJsonBtn = document.getElementById('download-json-btn');

// Live preview elements
const previewCard = document.getElementById('preview-card');
const previewIdLabel = document.getElementById('preview-id-label');
const previewPhoto = document.getElementById('preview-photo');
const previewInitials = document.getElementById('preview-initials');
const previewName = document.getElementById('preview-name');
const previewRole = document.getElementById('preview-role');
const previewLocation = document.getElementById('preview-location');
const previewBio = document.getElementById('preview-bio');
const previewContactList = document.getElementById('preview-contact-list');
const previewContactEmpty = document.getElementById('preview-contact-empty');
const previewEducationContent = document.getElementById('preview-education-content');
const previewEducationEmpty = document.getElementById('preview-education-empty');
const previewEduPrimary = document.getElementById('preview-edu-primary');
const previewEduSecondary = document.getElementById('preview-edu-secondary');
const previewEduAchievements = document.getElementById('preview-edu-achievements');
const previewCareerContent = document.getElementById('preview-career-content');
const previewCareerEmpty = document.getElementById('preview-career-empty');
const previewSkillsLine = document.getElementById('preview-skills-line');
const previewCareerList = document.getElementById('preview-career-list');
const previewInterestsList = document.getElementById('preview-interests-list');
const previewInterestsEmpty = document.getElementById('preview-interests-empty');
const previewLinksList = document.getElementById('preview-links-list');
const previewLinksEmpty = document.getElementById('preview-links-empty');
const previewDownloadBtn = document.getElementById('preview-download-btn');
const previewCopyIdBtn = document.getElementById('preview-copy-id-btn');

// Modals
const successModal = document.getElementById('success-modal');
const successModalClose = document.getElementById('success-modal-close');
const successModalDesc = document.getElementById('success-modal-desc');
const modalProfileId = document.getElementById('modal-profile-id');
const modalCopyIdBtn = document.getElementById('modal-copy-id-btn');
const modalProfileSummary = document.getElementById('modal-profile-summary');
const modalReviewBtn = document.getElementById('modal-review-btn');
const modalDownloadBtn = document.getElementById('modal-download-btn');

const resetModal = document.getElementById('reset-modal');
const resetModalClose = document.getElementById('reset-modal-close');
const resetCancelBtn = document.getElementById('reset-cancel-btn');
const resetConfirmBtn = document.getElementById('reset-confirm-btn');

// Toast container
const toastRegion = document.getElementById('toast-region');

/* --------------------------------------------------------------------------
   4. Helper & Formatting Utilities
   -------------------------------------------------------------------------- */

/**
 * Returns the currently selected preferred contact method, or an empty string.
 */
function getPreferredContact() {
  const checked = contactMethodRadios.find((radio) => radio.checked);
  return checked ? checked.value : '';
}

/**
 * Returns an array of selected favourite activity labels.
 */
function getSelectedActivities() {
  return activityCheckboxes.filter((cb) => cb.checked).map((cb) => cb.value);
}

/**
 * Builds up to 2 uppercase initials from a full name (fallback "PM").
 */
function getInitials(fullName) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Formats an ISO date string (YYYY-MM-DD) cleanly without timezone day-shift.
 */
function formatDate(isoDate) {
  if (!isoDate) return '';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return '';
  const localDate = new Date(parts[0], parts[1] - 1, parts[2]);
  if (Number.isNaN(localDate.getTime())) return '';
  return localDate.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Safely validates that a string is an http:// or https:// URL.
 * Rejects unsafe schemes like javascript: or data:.
 */
function getSafeHttpUrl(rawValue) {
  const trimmed = rawValue.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Generates a unique, human-readable Profile ID (e.g., PM-2026-8F4K2A).
 */
function generateUniqueProfileId() {
  const year = new Date().getFullYear();
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';

  if (window.crypto && window.crypto.getRandomValues) {
    const bytes = new Uint8Array(6);
    window.crypto.getRandomValues(bytes);
    for (const byte of bytes) {
      code += alphabet[byte % alphabet.length];
    }
  } else {
    for (let i = 0; i < 6; i += 1) {
      code += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
  }

  return `PM-${year}-${code}`;
}

/**
 * Displays a short, non-blocking toast message at the bottom-right corner.
 */
function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  toastRegion.appendChild(toast);

  // Trigger fade-in on next animation frame
  requestAnimationFrame(() => {
    toast.classList.add('is-visible');
  });

  window.setTimeout(() => {
    toast.classList.remove('is-visible');
    window.setTimeout(() => {
      toast.remove();
    }, 220);
  }, 3200);
}

/**
 * Copies text to the clipboard with a safe fallback for restricted contexts.
 */
async function copyTextToClipboard(text) {
  if (!text) return false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy textarea fallback
  }

  const temp = document.createElement('textarea');
  temp.value = text;
  temp.setAttribute('readonly', '');
  temp.style.position = 'fixed';
  temp.style.opacity = '0';
  document.body.appendChild(temp);
  temp.select();
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }
  temp.remove();
  return copied;
}

/**
 * Collects all current profile data into a clean, structured object.
 */
function collectProfileData() {
  return {
    profileId: state.profileId || null,
    generatedAt: state.generatedAt || null,
    personal: {
      fullName: fields.fullName.value.trim(),
      dateOfBirth: fields.dob.value,
      gender: fields.gender.value,
      email: fields.email.value.trim(),
      phone: fields.phone.value.trim(),
      country: fields.country.value.trim(),
      city: fields.city.value.trim(),
      address: fields.address.value.trim(),
      hasProfilePhoto: Boolean(state.photoDataUrl),
      photoFileName: state.photoName || null,
    },
    education: {
      highestQualification: fields.qualification.value,
      currentStatus: fields.eduStatus.value,
      institution: fields.institution.value.trim(),
      departmentOrMajor: fields.major.value.trim(),
      graduationYear: fields.gradYear.value.trim()
        ? Number(fields.gradYear.value.trim())
        : null,
      achievements: fields.achievements.value.trim(),
    },
    professional: {
      currentOccupation: fields.occupation.value.trim(),
      experienceLevel: fields.experience.value,
      technicalSkills: [...state.skills],
      languagesKnown: fields.languages.value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      careerInterests: fields.careerInterests.value.trim(),
    },
    about: {
      biography: fields.bio.value.trim(),
      hobbies: fields.hobbies.value.trim(),
      favouriteActivities: getSelectedActivities(),
    },
    social: {
      linkedin: fields.linkedin.value.trim(),
      github: fields.github.value.trim(),
      portfolio: fields.portfolio.value.trim(),
      preferredContactMethod: getPreferredContact(),
    },
  };
}

/* --------------------------------------------------------------------------
   5. Validation Rules & Accessible Error Display
   -------------------------------------------------------------------------- */

function setFieldError(inputEl, errorId, message) {
  const errorEl = document.getElementById(errorId);
  if (!errorEl) return;

  if (message) {
    errorEl.textContent = message;
    errorEl.hidden = false;
    if (inputEl) {
      inputEl.classList.add('is-invalid');
      inputEl.setAttribute('aria-invalid', 'true');
    }
  } else {
    errorEl.textContent = '';
    errorEl.hidden = true;
    if (inputEl) {
      inputEl.classList.remove('is-invalid');
      inputEl.removeAttribute('aria-invalid');
    }
  }
}

const validators = {
  fullName() {
    const val = fields.fullName.value.trim();
    if (!val) return 'Please enter your full name.';
    if (val.length < 2) return 'Full name should be at least 2 characters.';
    return '';
  },
  dob() {
    const val = fields.dob.value;
    if (!val) return 'Please select your date of birth.';
    const parts = val.split('-').map(Number);
    const chosen = new Date(parts[0], parts[1] - 1, parts[2]);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (Number.isNaN(chosen.getTime())) return 'Please enter a valid date.';
    if (chosen > today) return 'Date of birth cannot be in the future.';
    if (parts[0] < today.getFullYear() - 120) {
      return 'Please enter a realistic birth year.';
    }
    return '';
  },
  email() {
    const val = fields.email.value.trim();
    if (!val) return 'Please enter your email address.';
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailPattern.test(val)) {
      return 'Please enter a valid email address (for example, name@example.com).';
    }
    return '';
  },
  phone() {
    const val = fields.phone.value.trim();
    if (!val) return 'Please enter your phone number.';
    const digitsOnly = val.replace(/\D/g, '');
    const allowedChars = /^[+\d\s().-]+$/;
    if (!allowedChars.test(val) || digitsOnly.length < 7 || digitsOnly.length > 15) {
      return 'Please enter a valid phone number (7 to 15 digits).';
    }
    return '';
  },
  country() {
    if (!fields.country.value.trim()) return 'Please enter your country.';
    return '';
  },
  city() {
    if (!fields.city.value.trim()) return 'Please enter your city.';
    return '';
  },
  qualification() {
    if (!fields.qualification.value) return 'Please select your highest qualification.';
    return '';
  },
  gradYear() {
    const raw = fields.gradYear.value.trim();
    if (!raw) return '';
    const year = Number(raw);
    if (!Number.isInteger(year) || year < MIN_GRAD_YEAR || year > MAX_GRAD_YEAR) {
      return `Please enter a year between ${MIN_GRAD_YEAR} and ${MAX_GRAD_YEAR}.`;
    }
    return '';
  },
  bio() {
    if (fields.bio.value.length > MAX_BIO_LENGTH) {
      return `Biography cannot exceed ${MAX_BIO_LENGTH} characters.`;
    }
    return '';
  },
  linkedin() {
    const raw = fields.linkedin.value.trim();
    if (!raw) {
      if (getPreferredContact() === 'LinkedIn') {
        return 'Please provide your LinkedIn URL since LinkedIn is your preferred contact method.';
      }
      return '';
    }
    if (!getSafeHttpUrl(raw)) {
      return 'Please enter a valid URL starting with https:// or http://.';
    }
    return '';
  },
  github() {
    const raw = fields.github.value.trim();
    if (!raw) return '';
    if (!getSafeHttpUrl(raw)) {
      return 'Please enter a valid URL starting with https:// or http://.';
    }
    return '';
  },
  portfolio() {
    const raw = fields.portfolio.value.trim();
    if (!raw) return '';
    if (!getSafeHttpUrl(raw)) {
      return 'Please enter a valid URL starting with https:// or http://.';
    }
    return '';
  },
  preferredContact() {
    if (!getPreferredContact()) {
      return 'Please choose your preferred contact method.';
    }
    return '';
  },
};

const fieldErrorMap = [
  { key: 'fullName', el: fields.fullName, errorId: 'error-full-name' },
  { key: 'dob', el: fields.dob, errorId: 'error-dob' },
  { key: 'email', el: fields.email, errorId: 'error-email' },
  { key: 'phone', el: fields.phone, errorId: 'error-phone' },
  { key: 'country', el: fields.country, errorId: 'error-country' },
  { key: 'city', el: fields.city, errorId: 'error-city' },
  { key: 'qualification', el: fields.qualification, errorId: 'error-qualification' },
  { key: 'gradYear', el: fields.gradYear, errorId: 'error-grad-year' },
  { key: 'bio', el: fields.bio, errorId: 'error-bio' },
  { key: 'linkedin', el: fields.linkedin, errorId: 'error-linkedin' },
  { key: 'github', el: fields.github, errorId: 'error-github' },
  { key: 'portfolio', el: fields.portfolio, errorId: 'error-portfolio' },
  { key: 'preferredContact', el: contactMethodRadios[0], errorId: 'error-preferred-contact', isGroup: true },
];

function validateSingleField(key) {
  const entry = fieldErrorMap.find((item) => item.key === key);
  if (!entry || !validators[key]) return true;
  const message = validators[key]();
  setFieldError(entry.isGroup ? null : entry.el, entry.errorId, message);
  return !message;
}

function validateAllFields() {
  let errorCount = 0;
  let firstInvalidEl = null;

  for (const entry of fieldErrorMap) {
    const message = validators[entry.key]();
    setFieldError(entry.isGroup ? null : entry.el, entry.errorId, message);
    if (message) {
      errorCount += 1;
      if (!firstInvalidEl) {
        firstInvalidEl = entry.el;
      }
    }
  }

  if (errorCount > 0) {
    const noun = errorCount === 1 ? 'field' : 'fields';
    formErrorSummaryText.textContent = `Please review ${errorCount} highlighted ${noun} before generating your profile.`;
    formErrorSummary.hidden = false;
  } else {
    formErrorSummary.hidden = true;
    formErrorSummaryText.textContent = '';
  }

  return { isValid: errorCount === 0, firstInvalidEl };
}

function clearAllErrors() {
  for (const entry of fieldErrorMap) {
    setFieldError(entry.isGroup ? null : entry.el, entry.errorId, '');
  }
  photoErrorEl.hidden = true;
  photoErrorEl.textContent = '';
  skillFeedbackEl.hidden = true;
  skillFeedbackEl.textContent = '';
  formErrorSummary.hidden = true;
  formErrorSummaryText.textContent = '';
}

function refreshErrorSummaryIfVisible() {
  if (!state.hasSubmitted) return;
  const activeErrors = fieldErrorMap.filter((entry) => Boolean(validators[entry.key]())).length;
  if (activeErrors === 0) {
    formErrorSummary.hidden = true;
    formErrorSummaryText.textContent = '';
  } else {
    const noun = activeErrors === 1 ? 'field' : 'fields';
    formErrorSummaryText.textContent = `Please review ${activeErrors} highlighted ${noun} before generating your profile.`;
  }
}

/* --------------------------------------------------------------------------
   6. Profile Photo Upload & Compression
   -------------------------------------------------------------------------- */

function renderPhotoUI() {
  if (state.photoDataUrl) {
    formPhotoThumb.src = state.photoDataUrl;
    formPhotoThumb.alt = state.photoName ? `Preview of ${state.photoName}` : 'Uploaded profile photo';
    formPhotoThumb.hidden = false;
    formPhotoPlaceholder.hidden = true;
    photoStatusText.textContent = state.photoName || 'Profile photo uploaded';
    removePhotoBtn.hidden = false;
  } else {
    formPhotoThumb.removeAttribute('src');
    formPhotoThumb.hidden = true;
    formPhotoPlaceholder.hidden = false;
    photoStatusText.textContent = 'Upload a portrait or headshot';
    removePhotoBtn.hidden = true;
  }
}

/**
 * Resizes an uploaded image using an offscreen canvas so previews stay crisp
 * and LocalStorage drafts remain safely within browser quota limits.
 */
function resizeImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('The selected file is not a readable image.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > PHOTO_MAX_DIMENSION || height > PHOTO_MAX_DIMENSION) {
          const ratio = Math.min(PHOTO_MAX_DIMENSION / width, PHOTO_MAX_DIMENSION / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(typeof reader.result === 'string' ? reader.result : '');
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.src = typeof reader.result === 'string' ? reader.result : '';
    };
    reader.readAsDataURL(file);
  });
}

async function handlePhotoFile(file) {
  photoErrorEl.hidden = true;
  photoErrorEl.textContent = '';

  if (!file) return;

  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    photoErrorEl.textContent = 'Please upload a JPG, PNG, WebP, or GIF image.';
    photoErrorEl.hidden = false;
    fields.photo.value = '';
    return;
  }

  if (file.size > MAX_PHOTO_BYTES) {
    photoErrorEl.textContent = 'Image is larger than 5 MB. Please choose a smaller file.';
    photoErrorEl.hidden = false;
    fields.photo.value = '';
    return;
  }

  try {
    state.photoDataUrl = await resizeImageFile(file);
    state.photoName = file.name;
    renderPhotoUI();
    updatePreview();
    updateProgress();
    saveDraftNow();
  } catch (err) {
    photoErrorEl.textContent = err instanceof Error ? err.message : 'Unable to load image.';
    photoErrorEl.hidden = false;
    fields.photo.value = '';
  }
}

function removePhoto() {
  state.photoDataUrl = '';
  state.photoName = '';
  fields.photo.value = '';
  photoErrorEl.hidden = true;
  photoErrorEl.textContent = '';
  renderPhotoUI();
  updatePreview();
  updateProgress();
  saveDraftNow();
}

/* --------------------------------------------------------------------------
   7. Dynamic Technical Skills (Add / Remove)
   -------------------------------------------------------------------------- */

function renderSkills() {
  skillsListEl.textContent = '';

  state.skills.forEach((skill, index) => {
    const li = document.createElement('li');
    li.className = 'skill-item';

    const labelSpan = document.createElement('span');
    labelSpan.textContent = skill;

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'skill-remove-btn';
    removeBtn.setAttribute('aria-label', `Remove ${skill}`);
    removeBtn.title = `Remove ${skill}`;
    removeBtn.dataset.index = String(index);

    const svgNS = 'http://www.w3.org/2000/svg';
    const icon = document.createElementNS(svgNS, 'svg');
    icon.setAttribute('width', '14');
    icon.setAttribute('height', '14');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('fill', 'none');
    icon.setAttribute('aria-hidden', 'true');

    const path = document.createElementNS(svgNS, 'path');
    path.setAttribute('d', 'M6 6L18 18M18 6L6 18');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '2');
    path.setAttribute('stroke-linecap', 'round');

    icon.appendChild(path);
    removeBtn.appendChild(icon);

    li.appendChild(labelSpan);
    li.appendChild(removeBtn);
    skillsListEl.appendChild(li);
  });

  skillsEmptyEl.hidden = state.skills.length > 0;
}

function addSkillsFromInput() {
  const raw = skillInput.value.trim();
  skillFeedbackEl.hidden = true;
  skillFeedbackEl.textContent = '';

  if (!raw) {
    skillFeedbackEl.textContent = 'Enter a skill name before clicking Add Skill.';
    skillFeedbackEl.hidden = false;
    skillInput.focus();
    return;
  }

  const candidates = raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  if (candidates.length === 0) {
    skillFeedbackEl.textContent = 'Enter a valid skill name.';
    skillFeedbackEl.hidden = false;
    return;
  }

  let addedCount = 0;
  const duplicates = [];

  for (const candidate of candidates) {
    const clean = candidate.slice(0, 40);
    const exists = state.skills.some(
      (existing) => existing.toLowerCase() === clean.toLowerCase()
    );
    if (exists) {
      duplicates.push(clean);
    } else if (state.skills.length < 30) {
      state.skills.push(clean);
      addedCount += 1;
    }
  }

  if (state.skills.length >= 30 && addedCount === 0 && duplicates.length === 0) {
    skillFeedbackEl.textContent = 'You can add up to 30 technical skills.';
    skillFeedbackEl.hidden = false;
    return;
  }

  if (duplicates.length > 0 && addedCount === 0) {
    skillFeedbackEl.textContent = `"${duplicates[0]}" is already in your skills list.`;
    skillFeedbackEl.hidden = false;
    skillInput.select();
    return;
  }

  skillInput.value = '';
  renderSkills();
  updatePreview();
  updateProgress();
  saveDraftNow();

  if (duplicates.length > 0) {
    skillFeedbackEl.textContent = `Skipped duplicate: ${duplicates.join(', ')}.`;
    skillFeedbackEl.hidden = false;
  }
}

function removeSkillAt(index) {
  if (Number.isNaN(index) || index < 0 || index >= state.skills.length) return;
  state.skills.splice(index, 1);
  renderSkills();
  updatePreview();
  updateProgress();
  saveDraftNow();
}

/* --------------------------------------------------------------------------
   8. Biography Character Counter
   -------------------------------------------------------------------------- */

function updateBioCounter() {
  const length = fields.bio.value.length;
  bioCounterEl.textContent = `${length} / ${MAX_BIO_LENGTH}`;
  bioCounterEl.classList.toggle('is-near-limit', length >= 450 && length < MAX_BIO_LENGTH);
  bioCounterEl.classList.toggle('is-at-limit', length >= MAX_BIO_LENGTH);
}

/* --------------------------------------------------------------------------
   9. Live Profile Preview Renderer (Safe DOM Construction)
   -------------------------------------------------------------------------- */

function renderDefinitionRows(dlElement, rows) {
  dlElement.textContent = '';
  for (const [label, value] of rows) {
    if (!value) continue;
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.textContent = value;
    dlElement.appendChild(dt);
    dlElement.appendChild(dd);
  }
}

function updatePreview() {
  const fullName = fields.fullName.value.trim();
  const occupation = fields.occupation.value.trim();
  const experience = fields.experience.value;
  const city = fields.city.value.trim();
  const country = fields.country.value.trim();
  const bio = fields.bio.value.trim();

  // Banner Profile ID
  if (state.profileId) {
    previewIdLabel.textContent = `ID · ${state.profileId}`;
    previewCopyIdBtn.hidden = false;
  } else {
    previewIdLabel.textContent = 'Draft Profile';
    previewCopyIdBtn.hidden = true;
  }

  // Avatar (uploaded image or monogram initials)
  if (state.photoDataUrl) {
    previewPhoto.src = state.photoDataUrl;
    previewPhoto.alt = fullName ? `${fullName}'s profile photo` : 'Uploaded profile photo';
    previewPhoto.hidden = false;
    previewInitials.hidden = true;
  } else {
    previewPhoto.removeAttribute('src');
    previewPhoto.hidden = true;
    previewInitials.hidden = false;
    previewInitials.textContent = getInitials(fullName);
  }

  // Name
  previewName.textContent = fullName || 'Your Full Name';
  previewName.classList.toggle('is-placeholder', !fullName);

  // Role & Experience
  const roleParts = [occupation, experience].filter(Boolean);
  previewRole.textContent = roleParts.length > 0 ? roleParts.join(' · ') : 'Occupation · Experience level';
  previewRole.classList.toggle('is-placeholder', roleParts.length === 0);

  // Location
  const locationParts = [city, country].filter(Boolean);
  previewLocation.textContent = locationParts.length > 0 ? locationParts.join(', ') : 'City, Country';
  previewLocation.classList.toggle('is-placeholder', locationParts.length === 0);

  // Biography
  previewBio.textContent = bio || 'Your short biography will appear here as you write it.';
  previewBio.classList.toggle('is-placeholder', !bio);

  // Personal & Contact details
  const contactRows = [
    ['Email', fields.email.value.trim()],
    ['Phone', fields.phone.value.trim()],
    ['Preferred', getPreferredContact()],
    ['Born', formatDate(fields.dob.value)],
    ['Gender', fields.gender.value],
    ['Address', fields.address.value.trim()],
  ].filter(([, val]) => Boolean(val));

  renderDefinitionRows(previewContactList, contactRows);
  previewContactEmpty.hidden = contactRows.length > 0;

  // Educational Background
  const qualification = fields.qualification.value;
  const eduStatus = fields.eduStatus.value;
  const institution = fields.institution.value.trim();
  const major = fields.major.value.trim();
  const gradYear = fields.gradYear.value.trim();
  const achievements = fields.achievements.value.trim();

  const hasEducation = Boolean(
    qualification || eduStatus || institution || major || gradYear || achievements
  );
  previewEducationContent.hidden = !hasEducation;
  previewEducationEmpty.hidden = hasEducation;

  if (hasEducation) {
    const primaryLine = [qualification, major].filter(Boolean).join(' — ');
    if (primaryLine) {
      previewEduPrimary.textContent = primaryLine;
      previewEduSecondary.textContent = [
        institution,
        gradYear ? `Class of ${gradYear}` : '',
        eduStatus,
      ]
        .filter(Boolean)
        .join(' · ');
    } else if (institution) {
      previewEduPrimary.textContent = institution;
      previewEduSecondary.textContent = [
        gradYear ? `Class of ${gradYear}` : '',
        eduStatus,
      ]
        .filter(Boolean)
        .join(' · ');
    } else {
      previewEduPrimary.textContent =
        eduStatus || (gradYear ? `Class of ${gradYear}` : 'Academic Background');
      previewEduSecondary.textContent = eduStatus && gradYear ? `Class of ${gradYear}` : '';
    }
    previewEduSecondary.hidden = !previewEduSecondary.textContent;

    previewEduAchievements.textContent = achievements;
    previewEduAchievements.hidden = !achievements;
  }

  // Skills, Languages & Career Interests
  const languages = fields.languages.value.trim();
  const careerInterests = fields.careerInterests.value.trim();
  const hasCareer = state.skills.length > 0 || Boolean(languages || careerInterests);

  previewCareerContent.hidden = !hasCareer;
  previewCareerEmpty.hidden = hasCareer;

  if (hasCareer) {
    previewSkillsLine.textContent = state.skills.join(' · ');
    previewSkillsLine.hidden = state.skills.length === 0;

    const careerRows = [
      ['Languages', languages],
      ['Interests', careerInterests],
    ].filter(([, val]) => Boolean(val));
    renderDefinitionRows(previewCareerList, careerRows);
  }

  // Interests & Hobbies
  const activities = getSelectedActivities();
  const hobbies = fields.hobbies.value.trim();
  const interestRows = [
    ['Activities', activities.join(' · ')],
    ['Hobbies', hobbies],
  ].filter(([, val]) => Boolean(val));

  renderDefinitionRows(previewInterestsList, interestRows);
  previewInterestsEmpty.hidden = interestRows.length > 0;

  // Social Links (only safe http/https URLs become clickable anchors)
  previewLinksList.textContent = '';
  const socialDefs = [
    { label: 'LinkedIn', value: fields.linkedin.value },
    { label: 'GitHub', value: fields.github.value },
    { label: 'Portfolio', value: fields.portfolio.value },
  ];

  let renderedLinks = 0;
  for (const item of socialDefs) {
    const safeUrl = getSafeHttpUrl(item.value);
    if (!safeUrl) continue;
    const anchor = document.createElement('a');
    anchor.className = 'preview-social-link';
    anchor.href = safeUrl;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.textContent = `${item.label} ↗`;
    previewLinksList.appendChild(anchor);
    renderedLinks += 1;
  }

  previewLinksList.hidden = renderedLinks === 0;
  previewLinksEmpty.hidden = renderedLinks > 0;
}

/* --------------------------------------------------------------------------
   10. Animated Completion Progress Bar & Section Checkpoints
   -------------------------------------------------------------------------- */

function getCompletionStats() {
  const checks = [
    Boolean(state.photoDataUrl),
    Boolean(fields.fullName.value.trim()),
    Boolean(fields.dob.value),
    Boolean(fields.gender.value),
    Boolean(fields.email.value.trim()),
    Boolean(fields.phone.value.trim()),
    Boolean(fields.country.value.trim()),
    Boolean(fields.city.value.trim()),
    Boolean(fields.address.value.trim()),
    Boolean(fields.qualification.value),
    Boolean(fields.eduStatus.value),
    Boolean(fields.institution.value.trim()),
    Boolean(fields.major.value.trim()),
    Boolean(fields.gradYear.value.trim()),
    Boolean(fields.achievements.value.trim()),
    Boolean(fields.occupation.value.trim()),
    Boolean(fields.experience.value),
    state.skills.length > 0,
    Boolean(fields.languages.value.trim()),
    Boolean(fields.careerInterests.value.trim()),
    Boolean(fields.bio.value.trim()),
    Boolean(fields.hobbies.value.trim()),
    getSelectedActivities().length > 0,
    Boolean(fields.linkedin.value.trim()),
    Boolean(fields.github.value.trim()),
    Boolean(fields.portfolio.value.trim()),
    Boolean(getPreferredContact()),
  ];

  const completed = checks.filter(Boolean).length;
  const total = checks.length;
  const percent = Math.round((completed / total) * 100);
  return { completed, total, percent };
}

function updateProgress() {
  const { completed, total, percent } = getCompletionStats();

  progressPercentEl.textContent = `${percent}%`;
  progressFillEl.style.transform = `scaleX(${completed / total})`;
  progressBarRoleEl.setAttribute('aria-valuenow', String(percent));
  progressCountEl.textContent = `${completed} of ${total} fields completed`;

  // Update individual section checkpoints
  const sectionComplete = {
    personal: Boolean(
      fields.fullName.value.trim() &&
        fields.dob.value &&
        fields.email.value.trim() &&
        fields.phone.value.trim() &&
        fields.country.value.trim() &&
        fields.city.value.trim()
    ),
    education: Boolean(fields.qualification.value),
    professional: Boolean(
      fields.occupation.value.trim() || fields.experience.value || state.skills.length > 0
    ),
    about: Boolean(
      fields.bio.value.trim() || fields.hobbies.value.trim() || getSelectedActivities().length > 0
    ),
    contact: Boolean(getPreferredContact()),
  };

  Object.entries(sectionComplete).forEach(([key, isDone]) => {
    const link = stepLinks[key];
    if (!link) return;
    link.classList.toggle('is-complete', isDone);
    const indexEl = link.querySelector('.step-index');
    if (indexEl) {
      const orderMap = {
        personal: '01',
        education: '02',
        professional: '03',
        about: '04',
        contact: '05',
      };
      indexEl.textContent = isDone ? '✓' : orderMap[key];
    }
  });
}

/* --------------------------------------------------------------------------
   11. LocalStorage Auto-Save & Restore
   -------------------------------------------------------------------------- */

function buildDraftPayload(includePhoto = true) {
  return {
    savedAt: new Date().toISOString(),
    profileId: state.profileId,
    generatedAt: state.generatedAt,
    skills: [...state.skills],
    photoDataUrl: includePhoto ? state.photoDataUrl : '',
    photoName: includePhoto ? state.photoName : '',
    activities: getSelectedActivities(),
    preferredContact: getPreferredContact(),
    values: {
      fullName: fields.fullName.value,
      dob: fields.dob.value,
      gender: fields.gender.value,
      email: fields.email.value,
      phone: fields.phone.value,
      country: fields.country.value,
      city: fields.city.value,
      address: fields.address.value,
      qualification: fields.qualification.value,
      eduStatus: fields.eduStatus.value,
      institution: fields.institution.value,
      major: fields.major.value,
      gradYear: fields.gradYear.value,
      achievements: fields.achievements.value,
      occupation: fields.occupation.value,
      experience: fields.experience.value,
      languages: fields.languages.value,
      careerInterests: fields.careerInterests.value,
      bio: fields.bio.value,
      hobbies: fields.hobbies.value,
      linkedin: fields.linkedin.value,
      github: fields.github.value,
      portfolio: fields.portfolio.value,
    },
  };
}

function formatSavedTime(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Draft saved';
  return `Saved at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

function saveDraftNow() {
  window.clearTimeout(state.saveTimerId);
  try {
    const payload = buildDraftPayload(true);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    saveStatusEl.textContent = formatSavedTime(payload.savedAt);
  } catch {
    // Retry without photo if LocalStorage quota is exceeded
    try {
      const payloadWithoutPhoto = buildDraftPayload(false);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payloadWithoutPhoto));
      saveStatusEl.textContent = 'Text draft saved (photo too large for storage)';
    } catch {
      saveStatusEl.textContent = 'Browser storage unavailable';
    }
  }
}

function scheduleAutoSave() {
  window.clearTimeout(state.saveTimerId);
  state.saveTimerId = window.setTimeout(saveDraftNow, AUTOSAVE_DELAY_MS);
}

function restoreDraft() {
  let raw = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return;
  }

  if (!raw) return;

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return;

    const values = parsed.values || {};
    Object.keys(values).forEach((key) => {
      if (fields[key] && typeof values[key] === 'string') {
        fields[key].value = values[key];
      }
    });

    if (Array.isArray(parsed.skills)) {
      state.skills = parsed.skills
        .filter((item) => typeof item === 'string' && item.trim())
        .slice(0, 30);
    }

    if (
      typeof parsed.photoDataUrl === 'string' &&
      parsed.photoDataUrl.startsWith('data:image/')
    ) {
      state.photoDataUrl = parsed.photoDataUrl;
      state.photoName = typeof parsed.photoName === 'string' ? parsed.photoName : 'Saved photo';
    }

    if (Array.isArray(parsed.activities)) {
      const selectedSet = new Set(parsed.activities);
      activityCheckboxes.forEach((cb) => {
        cb.checked = selectedSet.has(cb.value);
      });
    }

    if (typeof parsed.preferredContact === 'string') {
      contactMethodRadios.forEach((radio) => {
        radio.checked = radio.value === parsed.preferredContact;
      });
    }

    if (typeof parsed.profileId === 'string') {
      state.profileId = parsed.profileId;
    }

    if (typeof parsed.generatedAt === 'string') {
      state.generatedAt = parsed.generatedAt;
    }

    renderPhotoUI();
    renderSkills();
    updateBioCounter();
    updatePreview();
    updateProgress();

    const { completed } = getCompletionStats();
    if (completed > 0) {
      saveStatusEl.textContent = parsed.savedAt ? formatSavedTime(parsed.savedAt) : 'Draft restored';
      showToast('Your saved profile draft was restored.');
    }
  } catch {
    // Ignore corrupted storage data safely
  }
}

/* --------------------------------------------------------------------------
   12. Download Profile as JSON
   -------------------------------------------------------------------------- */

function downloadProfileAsJson() {
  const { completed } = getCompletionStats();
  if (completed === 0) {
    showToast('Fill in a few profile fields before downloading JSON.');
    fields.fullName.focus();
    return;
  }

  const data = collectProfileData();
  const exportPayload = {
    source: 'ProfileMe',
    exportedAt: new Date().toISOString(),
    ...data,
  };

  const jsonString = JSON.stringify(exportPayload, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const nameSlug = (data.personal.fullName || 'profile')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
  const suffix = state.profileId ? state.profileId.toLowerCase() : 'draft';
  const fileName = `profileme-${nameSlug || 'user'}-${suffix}.json`;

  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(`Downloaded ${fileName}`);
}

/* --------------------------------------------------------------------------
   13. Accessible Modals (Success Popup & Reset Confirmation)
   -------------------------------------------------------------------------- */

function openModal(modalEl, focusTarget) {
  state.lastFocusedElement = document.activeElement;
  modalEl.hidden = false;
  document.body.classList.add('modal-open');

  requestAnimationFrame(() => {
    modalEl.classList.add('is-open');
    if (focusTarget) {
      focusTarget.focus();
    }
  });
}

function closeModal(modalEl, restoreFocus = true) {
  if (modalEl.hidden) return;
  modalEl.classList.remove('is-open');
  document.body.classList.remove('modal-open');

  window.setTimeout(() => {
    modalEl.hidden = true;
    if (
      restoreFocus &&
      state.lastFocusedElement &&
      typeof state.lastFocusedElement.focus === 'function'
    ) {
      state.lastFocusedElement.focus();
    }
  }, 200);
}

function openSuccessModal() {
  const fullName = fields.fullName.value.trim();
  const { percent } = getCompletionStats();
  const skillCount = state.skills.length;
  const skillText = `${skillCount} ${skillCount === 1 ? 'skill' : 'skills'}`;
  const timeText = new Date(state.generatedAt).toLocaleString([], {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  successModalDesc.textContent = `The profile for ${fullName} has been validated, assigned a unique ID, and saved to this browser.`;
  modalProfileId.textContent = state.profileId;
  modalCopyIdBtn.textContent = 'Copy ID';
  modalProfileSummary.textContent = `${percent}% complete · ${skillText} · Generated ${timeText}`;

  openModal(successModal, modalDownloadBtn);
}

/* --------------------------------------------------------------------------
   14. Submit & Reset Handlers
   -------------------------------------------------------------------------- */

function handleFormSubmit(event) {
  event.preventDefault();
  state.hasSubmitted = true;

  const { isValid, firstInvalidEl } = validateAllFields();
  if (!isValid) {
    if (firstInvalidEl) {
      firstInvalidEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      firstInvalidEl.focus({ preventScroll: true });
    }
    showToast('Please complete the highlighted required fields.');
    return;
  }

  // Generate a unique Profile ID on first submission (or keep existing if already assigned)
  if (!state.profileId) {
    state.profileId = generateUniqueProfileId();
  }
  state.generatedAt = new Date().toISOString();

  updatePreview();
  saveDraftNow();
  openSuccessModal();

  // Gently highlight the live preview card behind the modal
  previewCard.classList.remove('is-highlighted');
  void previewCard.offsetWidth;
  previewCard.classList.add('is-highlighted');
}

function performFormReset() {
  form.reset();
  state.skills = [];
  state.photoDataUrl = '';
  state.photoName = '';
  state.profileId = '';
  state.generatedAt = '';
  state.hasSubmitted = false;
  window.clearTimeout(state.saveTimerId);

  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }

  clearAllErrors();
  renderPhotoUI();
  renderSkills();
  updateBioCounter();
  updatePreview();
  updateProgress();
  saveStatusEl.textContent = 'Drafts save automatically';

  closeModal(resetModal, false);
  showToast('Profile form and saved draft have been reset.');
  window.setTimeout(() => {
    fields.fullName.scrollIntoView({ behavior: 'smooth', block: 'center' });
    fields.fullName.focus({ preventScroll: true });
  }, 220);
}

/* --------------------------------------------------------------------------
   15. Mobile Navigation & Active Scroll Highlight
   -------------------------------------------------------------------------- */

function setMobileMenuOpen(isOpen) {
  mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
  mobileNavDrawer.hidden = !isOpen;
}

function initScrollSpy() {
  const sections = Array.from(document.querySelectorAll('.form-section'));
  if (!('IntersectionObserver' in window) || sections.length === 0) return;

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

      if (visible.length === 0) return;
      const activeId = visible[0].target.id;
      navLinks.forEach((link) => {
        link.classList.toggle('is-active', link.dataset.section === activeId);
      });
    },
    {
      rootMargin: '-20% 0px -60% 0px',
      threshold: [0.1, 0.35, 0.6],
    }
  );

  sections.forEach((section) => observer.observe(section));
}

/* --------------------------------------------------------------------------
   16. Event Listeners & Initialization
   -------------------------------------------------------------------------- */

function bindEvents() {
  // Live updates for all standard inputs, selects, and textareas
  form.addEventListener('input', (event) => {
    const target = event.target;
    if (target === skillInput || target === fields.photo) {
      if (target === skillInput && !skillFeedbackEl.hidden) {
        skillFeedbackEl.hidden = true;
      }
      return;
    }

    if (target === fields.bio) {
      updateBioCounter();
    }

    // Re-validate immediately once a field has been marked invalid
    const matchedEntry = fieldErrorMap.find((entry) => entry.el === target);
    if (matchedEntry && (target.classList.contains('is-invalid') || state.hasSubmitted)) {
      validateSingleField(matchedEntry.key);
      refreshErrorSummaryIfVisible();
    }

    updatePreview();
    updateProgress();
    scheduleAutoSave();
  });

  form.addEventListener('change', (event) => {
    const target = event.target;
    if (target === fields.photo) return;

    if (target.name === 'preferredContact') {
      validateSingleField('preferredContact');
      if (fields.linkedin.classList.contains('is-invalid') || state.hasSubmitted) {
        validateSingleField('linkedin');
      }
      refreshErrorSummaryIfVisible();
    } else {
      const matchedEntry = fieldErrorMap.find((entry) => entry.el === target);
      if (matchedEntry && (target.classList.contains('is-invalid') || state.hasSubmitted)) {
        validateSingleField(matchedEntry.key);
        refreshErrorSummaryIfVisible();
      }
    }

    updatePreview();
    updateProgress();
    scheduleAutoSave();
  });

  // Gentle inline validation when leaving a field that the user has interacted with
  fieldErrorMap.forEach((entry) => {
    if (entry.isGroup || !entry.el) return;
    entry.el.addEventListener('blur', () => {
      if (entry.el.value.trim() !== '' || state.hasSubmitted) {
        validateSingleField(entry.key);
        refreshErrorSummaryIfVisible();
      }
    });
  });

  // Profile photo upload & drag-and-drop
  fields.photo.addEventListener('change', () => {
    const file = fields.photo.files && fields.photo.files[0];
    handlePhotoFile(file);
  });

  photoDropzone.addEventListener('dragover', (event) => {
    event.preventDefault();
    photoDropzone.classList.add('is-dragover');
  });

  photoDropzone.addEventListener('dragleave', (event) => {
    if (!photoDropzone.contains(event.relatedTarget)) {
      photoDropzone.classList.remove('is-dragover');
    }
  });

  photoDropzone.addEventListener('drop', (event) => {
    event.preventDefault();
    photoDropzone.classList.remove('is-dragover');
    const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
    handlePhotoFile(file);
  });

  removePhotoBtn.addEventListener('click', removePhoto);

  // Dynamic skills add/remove
  addSkillBtn.addEventListener('click', addSkillsFromInput);

  skillInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      addSkillsFromInput();
    }
  });

  skillsListEl.addEventListener('click', (event) => {
    const removeBtn = event.target.closest('.skill-remove-btn');
    if (!removeBtn) return;
    removeSkillAt(Number(removeBtn.dataset.index));
  });

  // Form submit, download JSON, and reset confirmation
  form.addEventListener('submit', handleFormSubmit);
  downloadJsonBtn.addEventListener('click', downloadProfileAsJson);
  previewDownloadBtn.addEventListener('click', downloadProfileAsJson);
  modalDownloadBtn.addEventListener('click', downloadProfileAsJson);

  resetFormBtn.addEventListener('click', () => {
    openModal(resetModal, resetCancelBtn);
  });

  // Copy Profile ID buttons (modal & preview footer)
  modalCopyIdBtn.addEventListener('click', async () => {
    const ok = await copyTextToClipboard(state.profileId);
    if (ok) {
      modalCopyIdBtn.textContent = 'Copied';
      showToast(`Copied ${state.profileId}`);
      window.setTimeout(() => {
        modalCopyIdBtn.textContent = 'Copy ID';
      }, 1800);
    }
  });

  previewCopyIdBtn.addEventListener('click', async () => {
    const ok = await copyTextToClipboard(state.profileId);
    if (ok) {
      showToast(`Copied ${state.profileId}`);
    }
  });

  // Modal close actions
  successModalClose.addEventListener('click', () => closeModal(successModal));
  modalReviewBtn.addEventListener('click', () => {
    closeModal(successModal);
    previewCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  successModal.addEventListener('click', (event) => {
    if (event.target === successModal) closeModal(successModal);
  });

  resetModalClose.addEventListener('click', () => closeModal(resetModal));
  resetCancelBtn.addEventListener('click', () => closeModal(resetModal));
  resetConfirmBtn.addEventListener('click', performFormReset);
  resetModal.addEventListener('click', (event) => {
    if (event.target === resetModal) closeModal(resetModal);
  });

  // Close active modal or mobile menu on Escape key
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (!successModal.hidden) closeModal(successModal);
    if (!resetModal.hidden) closeModal(resetModal);
    if (!mobileNavDrawer.hidden) setMobileMenuOpen(false);
  });

  // Header mobile drawer
  mobileMenuBtn.addEventListener('click', () => {
    const currentlyOpen = mobileMenuBtn.getAttribute('aria-expanded') === 'true';
    setMobileMenuOpen(!currentlyOpen);
  });

  mobileNavLinks.forEach((link) => {
    link.addEventListener('click', () => setMobileMenuOpen(false));
  });

  // Focus first field when clicking Start Building CTA
  if (headerStartBtn) {
    headerStartBtn.addEventListener('click', (event) => {
      event.preventDefault();
      document.getElementById('section-personal').scrollIntoView({ behavior: 'smooth' });
      window.setTimeout(() => fields.fullName.focus({ preventScroll: true }), 250);
    });
  }
}

function init() {
  // Prevent choosing future dates in the native date picker (using local date)
  const now = new Date();
  const localTodayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  fields.dob.setAttribute('max', localTodayIso);

  renderPhotoUI();
  renderSkills();
  updateBioCounter();
  updatePreview();
  updateProgress();

  // Restore any previously saved browser draft
  restoreDraft();

  bindEvents();
  initScrollSpy();
}

// Start the application once the DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
