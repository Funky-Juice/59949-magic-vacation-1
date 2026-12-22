const SPINNER_WAIT = 700;
const QUESTION_APPEAR_DURATION = 350;
const QUESTION_MOVE_DURATION = 400;
const ANSWER_APPEAR_DURATION = 350;
const LIFT_DURATION = 500;
const LIFT_STAGGER = 70;
const CHAT_EASING = `cubic-bezier(0.33, 0.23, 0.17, 0.87)`;
const PLACEHOLDER_DOTS_COUNT = 3;
const WIN_TRIP_QUESTION = `это антарктида?`;
const WIN_SUITCASE_QUESTION = `антарктида?`;
const ANSWER_YES = `Да`;
const ANSWER_NO = `Нет`;
const RESULT_TRIP = `result`;
const RESULT_SUITCASE = `result2`;
const GAME_RESULT_EVENT = `gameResult`;

const prefersReducedMotion = () => window.matchMedia(`(prefers-reduced-motion: reduce)`).matches;

let messageForm = null;
let messageField = null;
let messageList = null;
let chatBlock = null;
let chatTurnId = 0;
let isAnswering = false;
let pendingTimeouts = [];
let pendingAnimations = [];

const wait = (duration) => new Promise((resolve) => {
  const timeoutId = window.setTimeout(() => {
    pendingTimeouts = pendingTimeouts.filter((id) => id !== timeoutId);
    resolve();
  }, duration);

  pendingTimeouts.push(timeoutId);
});

const trackAnimation = (animation) => {
  pendingAnimations.push(animation);
  return animation;
};

const cancelPendingWork = () => {
  pendingTimeouts.forEach((timeoutId) => {
    window.clearTimeout(timeoutId);
  });
  pendingTimeouts = [];

  pendingAnimations.forEach((animation) => {
    animation.cancel();
  });
  pendingAnimations = [];

  if (messageList) {
    messageList.querySelectorAll(`.chat__message`).forEach((message) => {
      message.style.transform = ``;
      message.style.opacity = ``;
    });
  }
};

const scrollToLatest = () => {
  if (!chatBlock || !messageList) {
    return;
  }

  chatBlock.scrollTop = messageList.scrollHeight;
};

const setFieldEnabled = (isEnabled) => {
  if (!messageField) {
    return;
  }

  if (isEnabled) {
    messageField.removeAttribute(`disabled`);
    messageField.focus();
    return;
  }

  messageField.setAttribute(`disabled`, `true`);
};

const getOuterHeight = (element) => {
  const styles = window.getComputedStyle(element);
  const marginTop = parseFloat(styles.marginTop) || 0;
  const marginBottom = parseFloat(styles.marginBottom) || 0;

  return element.offsetHeight + marginTop + marginBottom;
};

const createMessageText = (text) => {
  const textElement = document.createElement(`p`);
  textElement.innerText = text;
  return textElement;
};

const createQuestionElement = (question) => {
  const messageElement = document.createElement(`li`);
  messageElement.classList.add(`chat__message`, `chat__message--outcoming`);
  messageElement.appendChild(createMessageText(question));
  return messageElement;
};

const createPlaceholder = () => {
  const placeholder = document.createElement(`div`);
  placeholder.classList.add(`chat__placeholder`);

  for (let i = 0; i < PLACEHOLDER_DOTS_COUNT; i++) {
    const dot = document.createElement(`span`);
    dot.classList.add(`chat__placeholder-dot`);
    placeholder.appendChild(dot);
  }

  return placeholder;
};

const createAnswerElement = (answerText) => {
  const answerElement = document.createElement(`li`);
  const textElement = createMessageText(answerText);

  textElement.classList.add(`hidden`);
  answerElement.classList.add(`chat__message`, `chat__message--incoming`, `chat__message--last`);
  answerElement.appendChild(createPlaceholder());
  answerElement.appendChild(textElement);

  return answerElement;
};

const createAnswerSpacer = (answerOffsetHeight) => {
  const spacer = document.createElement(`li`);
  spacer.classList.add(`chat__message`, `chat__message--incoming`);
  spacer.setAttribute(`aria-hidden`, `true`);
  spacer.style.height = `${answerOffsetHeight}px`;
  spacer.style.visibility = `hidden`;
  spacer.style.pointerEvents = `none`;
  return spacer;
};

const normalizeQuestion = (value) => value.trim().toLowerCase();

const getAnswerPayload = (normalizedQuestion) => {
  if (normalizedQuestion === WIN_TRIP_QUESTION) {
    return {
      text: ANSWER_YES,
      resultId: RESULT_TRIP,
    };
  }

  if (normalizedQuestion === WIN_SUITCASE_QUESTION) {
    return {
      text: ANSWER_YES,
      resultId: RESULT_SUITCASE,
    };
  }

  return {
    text: Math.random() < 0.5 ? ANSWER_YES : ANSWER_NO,
    resultId: null,
  };
};

const measurePair = (questionElement, answerElement) => {
  const listWidth = messageList.clientWidth;
  const previousQuestionStyle = questionElement.getAttribute(`style`);
  const previousAnswerStyle = answerElement.getAttribute(`style`);

  questionElement.style.position = `absolute`;
  questionElement.style.visibility = `hidden`;
  questionElement.style.pointerEvents = `none`;
  questionElement.style.width = `${listWidth}px`;
  answerElement.style.position = `absolute`;
  answerElement.style.visibility = `hidden`;
  answerElement.style.pointerEvents = `none`;
  answerElement.style.width = `${listWidth}px`;

  messageList.appendChild(questionElement);
  messageList.appendChild(answerElement);

  const questionHeight = getOuterHeight(questionElement);
  const answerHeight = getOuterHeight(answerElement);
  const answerOffsetHeight = answerElement.offsetHeight;

  questionElement.remove();
  answerElement.remove();

  if (previousQuestionStyle === null) {
    questionElement.removeAttribute(`style`);
  } else {
    questionElement.setAttribute(`style`, previousQuestionStyle);
  }

  if (previousAnswerStyle === null) {
    answerElement.removeAttribute(`style`);
  } else {
    answerElement.setAttribute(`style`, previousAnswerStyle);
  }

  return {
    pairHeight: questionHeight + answerHeight,
    answerHeight,
    answerOffsetHeight,
  };
};

const playAnimation = (element, keyframes, options) => {
  const animation = trackAnimation(element.animate(keyframes, options));

  return animation.finished.catch(() => undefined);
};

const clearMessageMotions = (messages) => {
  messages.forEach((message) => {
    message.getAnimations().forEach((animation) => {
      animation.cancel();
    });
    message.style.transform = ``;
  });
};

const liftPreviousMessages = (shift) => {
  const messages = Array.from(messageList.querySelectorAll(`.chat__message`));

  if (!messages.length || prefersReducedMotion() || shift <= 0) {
    return Promise.resolve(messages);
  }

  const animations = messages.map((message, index) => playAnimation(
      message,
      [
        {transform: `translateY(0)`},
        {transform: `translateY(-${shift}px)`},
      ],
      {
        duration: LIFT_DURATION,
        delay: index * LIFT_STAGGER,
        easing: CHAT_EASING,
        fill: `forwards`,
      }
  ));

  return Promise.all(animations).then(() => messages);
};

const appearQuestion = (questionElement) => {
  if (prefersReducedMotion()) {
    questionElement.style.opacity = ``;
    return Promise.resolve();
  }

  questionElement.style.opacity = `0`;

  return playAnimation(
      questionElement,
      [
        {opacity: 0},
        {opacity: 1},
      ],
      {
        duration: QUESTION_APPEAR_DURATION,
        easing: CHAT_EASING,
        fill: `forwards`,
      }
  ).then(() => {
    questionElement.getAnimations().forEach((animation) => {
      animation.cancel();
    });
    questionElement.style.opacity = ``;
  });
};

const moveQuestionUp = (questionElement, spacer, answerHeight) => {
  if (prefersReducedMotion()) {
    spacer.remove();
    questionElement.style.transform = ``;
    return Promise.resolve();
  }

  questionElement.style.transform = `translateY(${answerHeight}px)`;

  return playAnimation(
      questionElement,
      [
        {transform: `translateY(${answerHeight}px)`},
        {transform: `translateY(0)`},
      ],
      {
        duration: QUESTION_MOVE_DURATION,
        easing: CHAT_EASING,
        fill: `forwards`,
      }
  ).then(() => {
    spacer.remove();
    questionElement.getAnimations().forEach((animation) => {
      animation.cancel();
    });
    questionElement.style.transform = ``;
  });
};

const showAnswerText = (answerElement) => {
  const placeholder = answerElement.querySelector(`.chat__placeholder`);
  const textElement = answerElement.querySelector(`p`);

  if (placeholder) {
    placeholder.classList.add(`chat__placeholder--hidden`);
    placeholder.remove();
  }

  if (!textElement) {
    answerElement.classList.remove(`chat__message--last`);
    return Promise.resolve();
  }

  textElement.classList.remove(`hidden`);
  answerElement.classList.remove(`chat__message--last`);

  if (prefersReducedMotion()) {
    textElement.style.opacity = ``;
    return Promise.resolve();
  }

  textElement.style.opacity = `0`;

  return playAnimation(
      textElement,
      [
        {opacity: 0},
        {opacity: 1},
      ],
      {
        duration: ANSWER_APPEAR_DURATION,
        easing: CHAT_EASING,
        fill: `forwards`,
      }
  ).then(() => {
    textElement.getAnimations().forEach((animation) => {
      animation.cancel();
    });
    textElement.style.opacity = ``;
  });
};

const finishTurn = (resultId, turnId) => {
  if (turnId !== chatTurnId) {
    return;
  }

  isAnswering = false;

  if (resultId) {
    document.body.dispatchEvent(new CustomEvent(GAME_RESULT_EVENT, {
      detail: {
        target: resultId,
      },
    }));
    return;
  }

  setFieldEnabled(true);
};

const playAnswerTurn = (questionText, turnId) => {
  const normalizedQuestion = normalizeQuestion(questionText);
  const answerPayload = getAnswerPayload(normalizedQuestion);
  const questionElement = createQuestionElement(questionText.trim());
  const answerElement = createAnswerElement(answerPayload.text);
  const hasPreviousMessages = messageList.children.length > 0;
  const measurements = measurePair(questionElement, answerElement);

  const insertAndAnimatePair = (liftedMessages) => {
    if (turnId !== chatTurnId) {
      return Promise.resolve();
    }

    const spacer = prefersReducedMotion() ? null : createAnswerSpacer(measurements.answerOffsetHeight);

    messageList.appendChild(questionElement);

    if (spacer) {
      messageList.appendChild(spacer);
    }

    clearMessageMotions(liftedMessages);
    scrollToLatest();

    if (spacer) {
      questionElement.style.transform = `translateY(${measurements.answerHeight}px)`;
    }

    return appearQuestion(questionElement)
      .then(() => {
        if (turnId !== chatTurnId) {
          return undefined;
        }

        if (!spacer) {
          return undefined;
        }

        return moveQuestionUp(questionElement, spacer, measurements.answerHeight);
      })
      .then(() => {
        if (turnId !== chatTurnId) {
          return undefined;
        }

        messageList.appendChild(answerElement);
        scrollToLatest();
        return wait(SPINNER_WAIT);
      })
      .then(() => {
        if (turnId !== chatTurnId) {
          return undefined;
        }

        return showAnswerText(answerElement);
      })
      .then(() => {
        scrollToLatest();
        finishTurn(answerPayload.resultId, turnId);
      });
  };

  if (!hasPreviousMessages) {
    insertAndAnimatePair([]);
    return;
  }

  liftPreviousMessages(measurements.pairHeight).then((liftedMessages) => {
    insertAndAnimatePair(liftedMessages);
  });
};

const postQuestion = () => {
  if (!messageField || isAnswering) {
    return;
  }

  const questionText = messageField.value;
  const normalizedQuestion = normalizeQuestion(questionText);

  if (!normalizedQuestion) {
    return;
  }

  chatTurnId += 1;
  isAnswering = true;
  messageField.value = ``;
  setFieldEnabled(false);
  playAnswerTurn(questionText, chatTurnId);
};

export const stopChatSession = () => {
  chatTurnId += 1;
  isAnswering = false;
  cancelPendingWork();
  setFieldEnabled(false);
};

export const resetChat = () => {
  chatTurnId += 1;
  isAnswering = false;
  cancelPendingWork();

  if (messageList) {
    messageList.innerHTML = ``;
  }

  if (messageField) {
    messageField.value = ``;
  }

  setFieldEnabled(true);
};

export default () => {
  messageForm = document.getElementById(`message-form`);
  messageField = document.getElementById(`message-field`);
  messageList = document.getElementById(`messages`);
  chatBlock = document.querySelector(`.js-chat`);

  if (!messageForm || !messageField || !messageList || !chatBlock) {
    return;
  }

  messageForm.addEventListener(`submit`, (evt) => {
    evt.preventDefault();
    postQuestion();
  });
};
