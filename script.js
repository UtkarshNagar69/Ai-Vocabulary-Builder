const wordInput = document.querySelector("#wordInput");
const searchBtn = document.querySelector("#searchBtn");
const loading = document.querySelector("#loading");

const savedWords = document.querySelector("#savedWords");
const wordList = document.querySelector("#wordList");

const resultBox = document.querySelector("#resultBox");
const wordTitle = document.querySelector("#wordTitle");
const saveBtn = document.querySelector("#saveBtn");

const wordMeaning = document.querySelector("#wordMeaning");
const wordExample = document.querySelector("#wordExample");
const wordSynonyms = document.querySelector("#wordSynonyms");
const wordAntonyms = document.querySelector("#wordAntonyms");

const quizBox = document.querySelector("#quizBox");
const quizQuestion = document.querySelector("#quizQuestion");
const quizAnswer = document.querySelector("#quizAnswer");
const checkQuizBtn = document.querySelector("#checkQuiz");
const quizResult = document.querySelector("#quizResult");

const API_URL = "https://openrouter.ai/api/v1/chat/completions";
const API_KEY_STORAGE = "openrouter_api_key";

const getApiKey = () => {
  let key = localStorage.getItem(API_KEY_STORAGE);
  if (!key) {
    key = prompt("Please enter your OpenRouter API Key:");
    if (key && key.trim()) {
      key = key.trim();
      localStorage.setItem(API_KEY_STORAGE, key);
    } else {
      return null;
    }
  }
  return key;
};

const getWordInfo = async (word) => {
  const apikey = getApiKey();
  if (!apikey) {
    alert("OpenRouter API Key is required to search words.");
    return null;
  }

  loading.classList.remove("hidden");

  const promptText = `
Explain the English word "${word}" with:
1. Meaning
2. Example sentence
3. 3 synonyms (array)
4. 3 antonyms (array)
5. A simple fill-in-the-blank quiz

Return ONLY JSON:
{
  "meaning": "",
  "example": "",
  "synonyms": [],
  "antonyms": [],
  "quiz": {
    "question": "",
    "answer": ""
  }
}
`;

  try {
    const referer =
      window.location.origin && window.location.origin !== "null"
        ? window.location.origin
        : "http://localhost";

    const res = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apikey}`,
        "HTTP-Referer": referer,
        "X-Title": "Word Learning App",
      },
      body: JSON.stringify({
        model: "openai/gpt-4o-mini",
        messages: [{ role: "user", content: promptText }],
        temperature: 0.5,
      }),
    });

    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        localStorage.removeItem(API_KEY_STORAGE);
      }
      throw new Error(`API Error (${res.status})`);
    }

    const data = await res.json();
    const aiText = data?.choices?.[0]?.message?.content;
    if (!aiText) throw new Error("Empty AI response");

    const jsonMatch = aiText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("JSON Not Found");

    return JSON.parse(jsonMatch[0]);
  } catch (error) {
    console.error(error);
    alert(`Failed to Fetch Word Details: ${error.message}`);
    return null;
  } finally {
    loading.classList.add("hidden");
  }
};

searchBtn.addEventListener("click", async () => {
  const word = wordInput.value.trim();
  if (!word) return alert("Please Enter a Word");

  const wordDetails = await getWordInfo(word);
  if (!wordDetails) return;

  wordTitle.textContent = word.charAt(0).toUpperCase() + word.slice(1);
  wordMeaning.textContent = `Meaning: ${wordDetails.meaning || "N/A"}`;
  wordExample.textContent = `Example: ${wordDetails.example || "N/A"}`;
  wordSynonyms.textContent = `Synonyms: ${
    Array.isArray(wordDetails.synonyms) ? wordDetails.synonyms.join(", ") : "N/A"
  }`;
  wordAntonyms.textContent = `Antonyms: ${
    Array.isArray(wordDetails.antonyms) ? wordDetails.antonyms.join(", ") : "N/A"
  }`;

  quizQuestion.textContent = wordDetails.quiz?.question || "";
  quizBox.dataset.answer = (wordDetails.quiz?.answer || "").toLowerCase();
  quizAnswer.value = "";
  quizResult.textContent = "";
  quizResult.className = "mt-4 text-lg font-bold";

  resultBox.classList.remove("hidden");
  quizBox.classList.remove("hidden");
});

// Check Quiz
checkQuizBtn.addEventListener("click", () => {
  const userAnswer = quizAnswer.value.trim().toLowerCase();
  const correctAnswer = (quizBox.dataset.answer || "").trim().toLowerCase();
  if (!correctAnswer) return;

  if (userAnswer === correctAnswer) {
    quizResult.textContent = "✅ Correct Answer";
    quizResult.className = "mt-4 text-lg font-bold text-green-800";
  } else {
    quizResult.textContent = `❌ Wrong Answer, Correct: ${correctAnswer}`;
    quizResult.className = "mt-4 text-lg font-bold text-red-600";
  }
});

const loadSavedWords = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem("wordBank"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

let saved = loadSavedWords();

// Save Word
saveBtn.addEventListener("click", () => {
  const word = wordTitle.textContent.trim();
  if (!word) return;

  const alreadySaved = saved.some(
    (w) => w.toLowerCase() === word.toLowerCase()
  );
  if (!alreadySaved) {
    saved.push(word);
    localStorage.setItem("wordBank", JSON.stringify(saved));
    displaySavedWords();
    alert("Word Saved Successfully");
  } else {
    alert("Word Already Saved");
  }
});

// Display Saved Words
const displaySavedWords = () => {
  wordList.innerHTML = "";
  saved.forEach((word) => {
    const li = document.createElement("li");
    li.className = "flex items-center justify-between bg-white/10 px-3 py-2 rounded-lg";

    const span = document.createElement("span");
    span.textContent = word;

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.textContent = "❌";
    delBtn.className = "ml-2 text-red-500 hover:scale-110 transition-transform";
    delBtn.addEventListener("click", () => deleteWord(word));

    li.appendChild(span);
    li.appendChild(delBtn);
    wordList.appendChild(li);
  });
};

const deleteWord = (word) => {
  saved = saved.filter((w) => w !== word);
  localStorage.setItem("wordBank", JSON.stringify(saved));
  displaySavedWords();
};

// Render saved words on initial load
displaySavedWords();

// ENTER KEY
wordInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") searchBtn.click();
});