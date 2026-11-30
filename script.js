const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

let inventory = JSON.parse(localStorage.getItem("inventory")) || {
  Maggi: 20,
  Rice: 25,
  Oil: 12,
  Biscuits: 30
};

const micButton = document.getElementById("micButton");
const micLabel = document.getElementById("micLabel");
const status = document.getElementById("status");
const transcript = document.getElementById("transcript");
const message = document.getElementById("message");
const inventoryBody = document.getElementById("inventoryBody");
const itemCount = document.getElementById("itemCount");
const language = document.getElementById("language");
const resetButton = document.getElementById("resetButton");

function renderInventory() {
  inventoryBody.innerHTML = "";

  Object.entries(inventory).forEach(([product, quantity]) => {
    let row = document.createElement("tr");

    row.innerHTML = `
      <td>${product}</td>
      <td>${quantity}</td>
      <td>${quantity < 5 ? "Low stock" : "In stock"}</td>
    `;

    inventoryBody.appendChild(row);
  });

  itemCount.textContent = Object.keys(inventory).length + " products";
  localStorage.setItem("inventory", JSON.stringify(inventory));
}

function speak(text) {
  speechSynthesis.cancel();
  let utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = language.value;
  speechSynthesis.speak(utterance);
  message.textContent = text;
}

function findProduct(name) {
  name = name.toLowerCase().trim();

  return Object.keys(inventory).find(p =>
    p.toLowerCase() === name ||
    p.toLowerCase().includes(name) ||
    name.includes(p.toLowerCase())
  );
}

function processCommand(command) {
  command = command.toLowerCase().trim().replace(/[?.!,]/g, "");

  // Convert spoken numbers into digits
  const numberWords = {
    zero: 0, one: 1, two: 2, three: 3, four: 4,
    five: 5, six: 6, seven: 7, eight: 8, nine: 9,
    ten: 10, eleven: 11, twelve: 12, thirteen: 13,
    fourteen: 14, fifteen: 15, sixteen: 16,
    seventeen: 17, eighteen: 18, nineteen: 19,
    twenty: 20
  };

  for (const [word, number] of Object.entries(numberWords)) {
    command = command.replace(
      new RegExp(`\\b${word}\\b`, "g"),
      number
    );
  }

  // ADD STOCK
  let addMatch = command.match(
    /(?:add|increase|restock|put)\s+(\d+)\s+(.+)/i
  );

  if (addMatch) {
    let quantity = parseInt(addMatch[1]);
    let product = cleanProduct(addMatch[2]);
    let existing = findProduct(product);

    if (existing) {
      inventory[existing] += quantity;
    } else {
      inventory[capitalize(product)] = quantity;
    }

    renderInventory();
    speak(quantity + " " + product + " added successfully.");
    return;
  }

  // REMOVE STOCK
  let removeMatch = command.match(
    /(?:remove|sell|sold|subtract|decrease)\s+(\d+)\s+(.+)/i
  );

  if (removeMatch) {
    let quantity = parseInt(removeMatch[1]);
    let product = cleanProduct(removeMatch[2]);
    let existing = findProduct(product);

    if (!existing) {
      speak("Product not found.");
      return;
    }

    inventory[existing] = Math.max(
      0,
      inventory[existing] - quantity
    );

    renderInventory();
    speak(quantity + " " + existing + " removed successfully.");
    return;
  }

  // CHECK STOCK
  if (
    command.includes("how many") ||
    command.includes("how much") ||
    command.includes("stock") ||
    command.includes("inventory") ||
    command.includes("quantity")
  ) {
    let product = command
      .replace(/how many|how much|what is|tell me|check|stock of|stock|inventory of|inventory|quantity of|quantity|do i have|are left|is left|left|remaining|available|in my shop|in stock|please/g, "")
      .trim();

    product = cleanProduct(product);
    let existing = findProduct(product);

    if (existing) {
      speak("You have " + inventory[existing] + " " + existing + " remaining.");
    } else {
      speak("Product not found.");
    }

    return;
  }

  speak("Sorry, I could not understand that command. Please try again.");
}

function cleanProduct(product) {
  return product
    .replace(/packets? of /g, "")
    .replace(/bottles? of /g, "")
    .replace(/pieces? of /g, "")
    .replace(/items? of /g, "")
    .replace(/^of /g, "")
    .replace(/please/g, "")
    .trim();
}

function capitalize(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

if (!SpeechRecognition) {
  status.textContent = "Speech recognition not supported.";
} else {
  const recognition = new SpeechRecognition();

  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.lang = language.value;

  micButton.onclick = () => {
    recognition.lang = language.value;
    transcript.textContent = "Waiting for your voice...";
    status.textContent = "Listening...";
    message.textContent = "";
    micLabel.textContent = "Listening...";
    
    try {
      recognition.start();
    } catch (e) {
      status.textContent = e.message;
    }
  };

  recognition.onstart = () => {
    status.textContent = "Microphone active. Speak now!";
  };

  recognition.onresult = (event) => {
    let text = "";

    for (let i = 0; i < event.results.length; i++) {
      text += event.results[i][0].transcript;
    }

    transcript.textContent = text;

    if (event.results[event.results.length - 1].isFinal) {
      processCommand(text);
    }
  };

  recognition.onspeechstart = () => {
    status.textContent = "Voice detected!";
  };

  recognition.onspeechend = () => {
    status.textContent = "Processing voice...";
  };

  recognition.onend = () => {
    micLabel.textContent = "Tap to speak";
    status.textContent = "Recognition ended.";
  };

  recognition.onerror = (event) => {
    status.textContent = "Speech error: " + event.error;
    message.textContent = "Speech recognition error: " + event.error;
  };
}

resetButton.addEventListener("click", () => {
  inventory = {
    Maggi: 20,
    Rice: 25,
    Oil: 12,
    Biscuits: 30
  };

  renderInventory();
  transcript.textContent = "Your voice command will appear here.";
  message.textContent = "Inventory reset successfully.";
});

renderInventory();