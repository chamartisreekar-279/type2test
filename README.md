# Type2Test ⌨️

A minimalist typing speed test application built with HTML, CSS, and JavaScript. Practice typing, improve your accuracy, track your WPM, and monitor your progress over time.

## ✨ Features

- Typing Speed Test: Measure your typing speed in Words Per Minute (WPM).
- Real-Time Feedback: Instantly highlights correct and incorrect characters as you type.
- Multiple Test Modes: Choose between time-based and word-count-based tests.
- Flexible Settings: Select 15, 30, or 60-second tests, or practice with 30, 60, or 100 words.
- Accuracy Tracking: Monitor typing accuracy and total mistakes.
- Personal Best: Automatically saves your highest WPM score.
- Performance History: Visualize your typing progress with a WPM chart.
- Sound Effects: Toggle typing and interaction sounds on or off.
- Random Text: Fetches typing passages from an API with a local fallback.
- Responsive Design: Works across desktop and mobile devices.
- Local Storage: Saves your personal best, test history, and preferences on your device.

  
## 🛠️ Tech Stack

- HTML5
- CSS3
- JavaScript (Vanilla JS)
- HTML Canvas API
- Web Audio API
- Local Storage API
- DummyJSON Quotes API
- Google Fonts – JetBrains Mono

## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/YOUR-USERNAME/Type2Test.git
```

### 2. Navigate to the project folder

```bash
cd Type2Test
```

### 3. Run the application

Open `index.html` in your browser.

You can also use the **Live Server** extension in VS Code for local development.

## 📁 Project Structure

```text
Type2Test/
│
├── index.html      # Application structure
├── style.css       # Styling and responsive layout
├── script.js       # Typing test logic and functionality
└── README.md       # Project documentation

## How It Works

1. Choose a typing test mode.
2. Select your preferred time limit or word count.
3. Click **Start Test**.
4. Type the displayed passage as accurately and quickly as possible.
5. View your WPM, accuracy, mistakes, and completed characters.
6. Track your performance through the progress chart.

## Data Storage

Type2Test uses browser Local Storage to save:
- Highest WPM score
- Recent typing performance
- Previously displayed passages
- Sound preferences

Your progress is stored locally in your browser.

## 🤝 Contributing

Contributions, suggestions, and improvements are welcome!

Feel free to fork this repository and submit a pull request.

## 📄 License

This project is open-source and available for personal and educational use.

---

Type2Test — Practice a little faster every day.
