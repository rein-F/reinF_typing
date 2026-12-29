(() => {
  const vocabulary = (
    "the quiet morning brings a fresh chance to learn and grow every small step can lead somewhere new " +
    "take your time find a rhythm and let each word arrive with care practice makes the difficult feel " +
    "simple when patience meets a little curiosity build a habit that works for you and enjoy the journey " +
    "clear thoughts move freely across the page steady hands follow along ideas become real one keystroke " +
    "at a time pause when you need to breathe then begin again with focus and confidence"
  ).split(" ");

  const input = document.querySelector("#typing-input");
  const wordsNode = document.querySelector("#words");
  const area = document.querySelector("#typing-area");
  const timerNode = document.querySelector("#timer");
  const speedNode = document.querySelector("#speed");
  const accuracyNode = document.querySelector("#accuracy");
  const caretNode = document.querySelector("#caret");
  const resultNode = document.querySelector("#result");
  const testCardNode = document.querySelector(".test-card");
  const resultWpmNode = document.querySelector("#result-wpm");
  const resultAccuracyNode = document.querySelector("#result-accuracy");
  const resultRawNode = document.querySelector("#result-raw");
  const correctCharactersNode = document.querySelector("#characters-correct");
  const errorCharactersNode = document.querySelector("#characters-error");
  const resultDurationNode = document.querySelector("#result-duration");
  const chartEndNode = document.querySelector("#chart-end");
  const speedLineNode = document.querySelector("#speed-line");
  const rawLineNode = document.querySelector("#raw-line");
  const durationButtons = [...document.querySelectorAll("[data-duration]")];
  let duration = 30;
  let target = "";
  let startedAt = 0;
  let intervalId = 0;
  let finished = false;
  let samples = [];
  let scrollOffset = 0;

  function makeText() {
    const chosen = [];
    while (chosen.join(" ").length < 380) {
      chosen.push(vocabulary[Math.floor(Math.random() * vocabulary.length)]);
    }
    return chosen.join(" ");
  }

  function render() {
    const typed = input.value;
    const fragment = document.createDocumentFragment();
    let characterIndex = 0;
    const words = target.split(" ");

    words.forEach((word, wordIndex) => {
      const wordNode = document.createElement("span");
      wordNode.className = "word";

      for (let index = 0; index < word.length; index += 1) {
        const character = document.createElement("span");
        character.className = "character";
        character.textContent = word[index];
        if (characterIndex < typed.length) {
          character.classList.add(typed[characterIndex] === target[characterIndex] ? "correct" : "incorrect");
        } else if (characterIndex === typed.length && !finished) {
          character.classList.add("current");
        }
        wordNode.append(character);
        characterIndex += 1;
      }

      fragment.append(wordNode);
      if (wordIndex < words.length - 1) {
        const space = document.createElement("span");
        space.className = "word-space";
        space.textContent = " ";
        fragment.append(space);
        characterIndex += 1;
      }
    });

    wordsNode.replaceChildren(fragment);
    updateCaretAndScroll();
  }

  function updateCaretAndScroll() {
    if (finished) {
      caretNode.style.opacity = "0";
      return;
    }

    const currentCharacter = wordsNode.querySelector(".character.current");
    const caretTarget = currentCharacter
      ? currentCharacter
      : [...wordsNode.querySelectorAll(".character")].at(-1);

    if (!caretTarget) return;

    requestAnimationFrame(() => {
      const areaRect = area.getBoundingClientRect();
      const targetRect = caretTarget.getBoundingClientRect();
      const x = currentCharacter
        ? targetRect.left - areaRect.left
        : targetRect.right - areaRect.left;
      const y = targetRect.top - areaRect.top;
      caretNode.style.height = `${targetRect.height}px`;
      caretNode.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    });
  }

  function getStats() {
    const typed = input.value;
    let correct = 0;
    for (let index = 0; index < typed.length; index += 1) {
      if (typed[index] === target[index]) correct += 1;
    }
    const elapsedMinutes = startedAt ? Math.max((Date.now() - startedAt) / 60000, 1 / 60) : 0;
    return {
      wpm: elapsedMinutes ? Math.round((correct / 5) / elapsedMinutes) : 0,
      rawWpm: elapsedMinutes ? Math.round((typed.length / 5) / elapsedMinutes) : 0,
      correct,
      accuracy: typed.length ? Math.round((correct / typed.length) * 100) : 100
    };
  }

  function updateStats() {
    const { wpm, accuracy } = getStats();
    speedNode.innerHTML = `${wpm}<small> wpm</small>`;
    accuracyNode.innerHTML = `${accuracy}<small>%</small>`;
  }

  function renderChart() {
    const maxWpm = Math.max(100, Math.ceil(Math.max(...samples.map((sample) => sample.rawWpm)) / 20) * 20);
    const toPoints = (key) => samples.map((sample) => {
      const x = 20 + (Math.min(sample.second, duration) / duration) * 960;
      const y = 200 - (Math.min(sample[key], maxWpm) / maxWpm) * 180;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(" ");

    speedLineNode.setAttribute("points", toPoints("wpm"));
    rawLineNode.setAttribute("points", toPoints("rawWpm"));
  }

  function stopTest() {
    if (finished) return;
    finished = true;
    clearInterval(intervalId);
    area.classList.remove("is-active");
    const { wpm, rawWpm, accuracy, correct } = getStats();
    const elapsedSeconds = Math.min(duration, Math.max((Date.now() - startedAt) / 1000, 1));
    const finalSample = { second: elapsedSeconds, wpm, rawWpm };
    if (samples.length && samples[samples.length - 1].second === elapsedSeconds) {
      samples[samples.length - 1] = finalSample;
    } else {
      samples.push(finalSample);
    }

    timerNode.innerHTML = `0<small>s</small>`;
    speedNode.innerHTML = `${wpm}<small> wpm</small>`;
    accuracyNode.innerHTML = `${accuracy}<small>%</small>`;
    resultWpmNode.textContent = String(wpm);
    resultAccuracyNode.textContent = `${accuracy}%`;
    resultRawNode.textContent = String(rawWpm);
    correctCharactersNode.textContent = String(correct);
    errorCharactersNode.textContent = String(input.value.length - correct);
    resultDurationNode.textContent = `${duration}s`;
    chartEndNode.textContent = `${duration}s`;
    renderChart();
    testCardNode.classList.add("is-finished");
    resultNode.classList.add("is-visible");
    render();
  }

  function startTest() {
    if (startedAt || finished) return;
    startedAt = Date.now();
    samples = [{ second: 0, wpm: 0, rawWpm: 0 }];
    area.classList.add("is-active");
    intervalId = window.setInterval(() => {
      const remaining = Math.max(0, duration - Math.floor((Date.now() - startedAt) / 1000));
      timerNode.innerHTML = `${remaining}<small>s</small>`;
      updateStats();
      const elapsedSecond = Math.floor((Date.now() - startedAt) / 1000);
      if (elapsedSecond > samples[samples.length - 1].second) {
        samples.push({ second: elapsedSecond, ...getStats() });
      }
      if (remaining === 0) stopTest();
    }, 100);
  }

  function reset() {
    clearInterval(intervalId);
    input.value = "";
    startedAt = 0;
    finished = false;
    scrollOffset = 0;
    target = makeText();
    wordsNode.style.transform = "translate3d(0, 0, 0)";
    timerNode.innerHTML = `${duration}<small>s</small>`;
    speedNode.innerHTML = "0<small> wpm</small>";
    accuracyNode.innerHTML = "100<small>%</small>";
    resultNode.classList.remove("is-visible");
    testCardNode.classList.remove("is-finished");
    speedLineNode.setAttribute("points", "");
    rawLineNode.setAttribute("points", "");
    area.classList.remove("is-active");
    render();
  }

  input.addEventListener("input", () => {
    if (finished) return;
    if (input.value.length > target.length) input.value = input.value.slice(0, target.length);
    if (input.value.length) startTest();
    render();
    updateStats();
    if (input.value.length === target.length) stopTest();
  });

  area.addEventListener("click", () => input.focus());
  function restartTest() {
    reset();
    input.focus();
  }

  document.querySelector("#restart").addEventListener("click", restartTest);
  document.querySelector("#result-restart").addEventListener("click", restartTest);

  durationButtons.forEach((button) => {
    button.addEventListener("click", () => {
      duration = Number(button.dataset.duration);
      durationButtons.forEach((option) => option.setAttribute("aria-pressed", String(option === button)));
      reset();
      input.focus();
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      reset();
      input.focus();
    }
    if (event.key === "Enter" && event.target === document.body) {
      reset();
      input.focus();
    }
  });

  reset();
})();
