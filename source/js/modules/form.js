const POPUP_OPEN_CLASS = `popup--open`;

let popup = null;
let popupCloseBtn = null;
let popupOverlay = null;
let lastEmailField = null;
let isPopupOpen = false;

const adaptPlaceholder = (el) => {
  if ((window.innerWidth / window.innerHeight < 1) || (window.innerWidth < 769)) {
    el.placeholder = `e-mail`;
  } else {
    el.placeholder = `e-mail для регистации результата и получения приза`;
  }
};

const closeResultPopup = ({restoreFocus = true} = {}) => {
  if (!popup || !isPopupOpen) {
    return;
  }

  popup.classList.remove(POPUP_OPEN_CLASS);
  popup.setAttribute(`aria-hidden`, `true`);
  isPopupOpen = false;

  if (restoreFocus && lastEmailField) {
    lastEmailField.focus();
  }

  lastEmailField = null;
};

export const hideResultPopup = () => {
  closeResultPopup({restoreFocus: false});
};

const showResultPopup = (field) => {
  if (!popup || !popupCloseBtn) {
    return;
  }

  lastEmailField = field;
  popup.classList.add(POPUP_OPEN_CLASS);
  popup.setAttribute(`aria-hidden`, `false`);
  isPopupOpen = true;

  window.requestAnimationFrame(() => {
    if (isPopupOpen && popupCloseBtn) {
      popupCloseBtn.focus();
    }
  });
};

const onResultFormSubmit = (evt) => {
  evt.preventDefault();

  const form = evt.currentTarget;
  const field = form.querySelector(`input[type="email"]`);

  if (field) {
    field.value = ``;
  }

  showResultPopup(field);
};

const onPopupKeydown = (evt) => {
  if (evt.key === `Escape` && isPopupOpen) {
    evt.preventDefault();
    closeResultPopup();
  }
};

export default () => {
  const emailFields = document.querySelectorAll(`input[type="email"]`);
  const resultForms = document.querySelectorAll(`.form--result`);

  popup = document.querySelector(`.js-result-popup`);
  popupCloseBtn = document.querySelector(`.js-result-popup-close`);
  popupOverlay = document.querySelector(`.js-result-popup-overlay`);

  for (let i = 0; i < emailFields.length; i++) {
    adaptPlaceholder(emailFields[i]);
    window.addEventListener(`resize`, () => {
      adaptPlaceholder(emailFields[i]);
    });
  }

  for (let i = 0; i < resultForms.length; i++) {
    resultForms[i].addEventListener(`submit`, onResultFormSubmit);
  }

  if (popupCloseBtn) {
    popupCloseBtn.addEventListener(`click`, () => {
      closeResultPopup();
    });
  }

  if (popupOverlay) {
    popupOverlay.addEventListener(`click`, () => {
      closeResultPopup();
    });
  }

  document.addEventListener(`keydown`, onPopupKeydown);
};
