const themeToggle = document.querySelector(".theme-toggle");
const promptForm = document.querySelector(".prompt-form");
const promptInput = document.querySelector(".prompt-input");
const promptBtn = document.querySelector(".prompt-btn");
const generateBtn = document.querySelector(".generate-btn");
const modelSelect = document.querySelector("#model-select");
const countSelect = document.querySelector("#count-select");
const ratioSelect = document.querySelector("#ratio-select");
const gridGallery = document.querySelector(".gallery-grid");

// Hugging face api key using
const API_KEY = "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";
const baseSize = 512;

const examplePrompt = [
    "A magic forest with glowing plants and fairy homes among giant mushrooms",
    "An old steampunk airship floating through golden clouds at sunset",
    "A future Mars colony with glass domes and gardens against red mountains",
    "A dragon sleeping on gold coins in a crystal cave",
    "A underwater kingdom with merpeople and glowing coral building",
    "A floating island with waterfalls pouring into clouds below",
    "A witch's cottage in fall with magic herbs in the garden",
    "A robot painting in a sunny studio with art supplies around it",
    "A magical library with floating glowing books and spiral staircases",
    "A japanese shrine during cherry blossom season with lanterns and misty"
];

// Initialize theme
(() => {
    const savedTheme = localStorage.getItem("theme");
    const systemPreferDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

    const isDarkTheme = savedTheme === "dark" || (!savedTheme && systemPreferDark);
    document.body.classList.toggle("dark-theme", isDarkTheme);
    themeToggle.querySelector("i").className = isDarkTheme ? "fa-solid fa-sun" : "fa-solid fa-moon";
})();

// Switch between light and dark themes
const toggleTheme = () => {
    const isDarkTheme = document.body.classList.toggle("dark-theme");
    localStorage.setItem("theme", isDarkTheme ? "dark" : "light");
    themeToggle.querySelector("i").className = isDarkTheme ? "fa-solid fa-sun" : "fa-solid fa-moon";
};

const getImageDimensions = (aspectRatio) => {
    const [width, height] = aspectRatio.split("/").map(Number);
    const scaleFactor = baseSize / Math.sqrt(width * height);

    let calculateWidth = Math.round(width * scaleFactor);
    let calculateHeight = Math.round(height * scaleFactor);

    // Ensure dimensions are multiple of 16 (model requirements)
    calculateWidth = Math.floor(calculateWidth / 16) * 16;
    calculateHeight = Math.floor(calculateHeight / 16) * 16;

    return { width: calculateWidth, height: calculateHeight };
};

// Replacing loading spinner with the actual image
const updateImageCard = (imgIndex, imgUrl) => {
    const imgCard = document.getElementById(`img-card-${imgIndex}`);
    if (!imgCard) return;

    imgCard.classList.remove("loading");
    imgCard.innerHTML = `<img src="${imgUrl}" class="result-img" alt="AI generated image">
                        <div class="img-overlay">
                            <a href="${imgUrl}" class="img-download-btn" download="ai-image-${Date.now()}-${imgIndex}.png">
                            <i class="fa-solid fa-download"></i>
                            </a>
                        </div>`;
};

// Show error message to user
const showError = (message) => {
    // Remove any existing error messages
    const existingError = document.querySelector('.error-message');
    if (existingError) {
        existingError.remove();
    }
    
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.innerHTML = `
        <div class="error-content">
            <i class="fa-solid fa-circle-exclamation"></i>
            <p>${message}</p>
            <button class="error-close"><i class="fa-solid fa-xmark"></i></button>
        </div>
    `;
    
    document.body.appendChild(errorDiv);
    
    // Add click event to close button
    errorDiv.querySelector('.error-close').addEventListener('click', () => {
        errorDiv.remove();
    });
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (errorDiv.parentNode) {
            errorDiv.remove();
        }
    }, 5000);
};

// Send request to Hugging Face API to create images
const generateImages = async (selectedModel, imageCount, aspectRatio, promptText) => {
    const MODEL_URL = `https://api-inference.huggingface.co/models/${selectedModel}`;
    const { width, height } = getImageDimensions(aspectRatio);
    
    generateBtn.setAttribute("disabled", "true");
    generateBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Generating...';

    // Create an array of image generation promises
    const imagePromises = Array.from({ length: imageCount }, async (_, i) => {
        try {
            const response = await fetch(MODEL_URL, {
                headers: {
                    Authorization: `Bearer ${API_KEY}`,
                    "Content-Type": "application/json",
                },
                method: "POST",
                body: JSON.stringify({
                    inputs: promptText,
                    parameters: { 
                        width, 
                        height,
                        num_inference_steps: 20 // Add parameter for better results
                    }
                }),
            });
            
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
            }
            
            const result = await response.blob();
            
            // Convert response to an image URL and update the image card
            updateImageCard(i, URL.createObjectURL(result));
        } catch (error) {
            console.error("Image generation error:", error);
            const imgCard = document.getElementById(`img-card-${i}`);
            if (imgCard) {
                imgCard.classList.replace("loading", "error");
                imgCard.querySelector(".status-text").textContent = "Generation failed!";
            }
            
            // Show user-friendly error message
            showError("Image generation failed. Please try again with a different prompt or model.");
        }
    });
    
    await Promise.allSettled(imagePromises);
    generateBtn.removeAttribute("disabled");
    generateBtn.innerHTML = '<i class="fa-solid fa-wand-sparkles"></i> Generate';
};

const createImageCards = (selectedModel, imageCount, aspectRatio, promptText) => {
    gridGallery.innerHTML = "";
    for (let i = 0; i < imageCount; i++) {
        gridGallery.innerHTML += `<div class="img-card loading" id="img-card-${i}" style="aspect-ratio: ${aspectRatio}">
                        <div class="status-container">
                            <div class="spinner"></div>
                            <i class="fa-solid fa-triangle-exclamation"></i>
                            <p class="status-text">Generating...</p>
                        </div>
                    </div>`;
    }

    generateImages(selectedModel, imageCount, aspectRatio, promptText);
};

// Validate form before submission
const validateForm = () => {
    if (!promptInput.value.trim()) {
        showError("Please enter a prompt description");
        promptInput.focus();
        return false;
    }
    
    if (!modelSelect.value) {
        showError("Please select a model");
        modelSelect.focus();
        return false;
    }
    
    if (!countSelect.value) {
        showError("Please select image count");
        countSelect.focus();
        return false;
    }
    
    if (!ratioSelect.value) {
        showError("Please select aspect ratio");
        ratioSelect.focus();
        return false;
    }
    
    return true;
};

// Handle form submission
const handleFormSubmit = (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    const selectedModel = modelSelect.value;
    const imageCount = parseInt(countSelect.value) || 1;
    const aspectRatio = ratioSelect.value || "1/1";
    const promptText = promptInput.value.trim();

    createImageCards(selectedModel, imageCount, aspectRatio, promptText);
};

// Fill prompt input with random example
promptBtn.addEventListener("click", () => {
    const prompt = examplePrompt[Math.floor(Math.random() * examplePrompt.length)];
    promptInput.value = prompt;
    promptInput.focus();
});

promptForm.addEventListener("submit", handleFormSubmit);
themeToggle.addEventListener("click", toggleTheme);

// Add event listeners for select fields to clear error state when changed
[modelSelect, countSelect, ratioSelect].forEach(select => {
    select.addEventListener('change', () => {
        select.style.borderColor = ''; // Reset border color
    });
});

// Add input event to prompt input to clear error state
promptInput.addEventListener('input', () => {
    promptInput.style.borderColor = ''; // Reset border color
});