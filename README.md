
# Brain Rot Assessment

An end-to-end machine learning web application that analyzes digital habits and predicts cognitive decay categories using a Random Forest classifier.

[![Live Demo](https://img.shields.io/badge/Live_Demo-Try_the_App-2EA44F?style=for-the-badge&logo=github)](https://a7mad-69.github.io/brain-rot-assessment/)

## Technologies

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Scikit-learn](https://img.shields.io/badge/Scikit--learn-F7931E?style=for-the-badge&logo=scikitlearn&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white)

## Project Overview

Brain Rot Assessment transforms a data science project into an interactive web application that explores the relationship between digital habits and cognitive performance.

Users complete a 10-question assessment and receive personalized predictions, probability distributions, behavioral insights, and recommendations.

## Application Screenshots

### Landing Page
A modern and responsive interface introducing the assessment.

![Landing Page](images/landing.png)

### Interactive Questionnaire
A 10-question assessment covering users' digital habits and lifestyle.

![Questionnaire](images/questionnaire.png)

### Prediction Results
Personalized classification results, probability distributions, behavioral insights, and recommendations.

![Prediction Results](images/results.png)

## Key Features

- Interactive 10-question assessment
- Random Forest classification model
- Four cognitive decay categories
- Personalized behavioral insights
- Probability visualizations
- Data-driven habit comparisons
- Responsive user interface
- Client-side machine learning inference
- No backend server required for the deployed version

## Model Performance

The model was trained and evaluated using a dataset of 9,000 records with an 80/20 train-test split.

| Metric | Result |
|---|---:|
| Total Records | 9,000 |
| Training Samples | 7,200 |
| Testing Samples | 1,800 |
| Test Accuracy | 86.4% |
| Macro F1 Score | 81.9% |
| Balanced Accuracy | 83.7% |
| Random Forest Trees | 300 |
| Input Features | 10 |

Outcome-related features were excluded to prevent target leakage.

## Classification Categories

- Normal
- Mild
- Severe
- Acute

## System Architecture

```mermaid
flowchart TD
    A[Dataset] --> B[Data Cleaning and Preprocessing]
    B --> C[Random Forest Training]
    C --> D[Model Evaluation]
    D --> E[Model Export to JSON]
    E --> F[JavaScript Inference Engine]
    G[React Questionnaire] --> F
    F --> H[Predictions and Probabilities]
    H --> I[Personalized Insights and Recommendations]
```

## Deployment

The trained Random Forest model is exported to JSON and executed directly inside the browser using JavaScript.

The application is built with Vite and deployed through GitHub Actions to GitHub Pages.

This architecture eliminates the need for a continuously running backend server.

## Run Locally

Clone the repository:

```bash
git clone -b github-pages https://github.com/a7mad-69/brain-rot-assessment.git
cd brain-rot-assessment/frontend
npm install
npm run dev
```

## Related Project

The exploratory data analysis behind this application is available in a separate repository:

[Brainrot Data Analysis](https://github.com/a7mad-69/Brainrot-Data-Analysis)

## Limitations

- Predictions reflect patterns learned from a single dataset.
- User inputs are self-reported estimates.
- The model has not been clinically validated.
- Classification probabilities are not medical risk probabilities.

## Disclaimer

This application is intended for educational purposes only and should not be used as a medical diagnostic tool.

## Author

Ahmed Mostafa

[GitHub Profile](https://github.com/a7mad-69)
