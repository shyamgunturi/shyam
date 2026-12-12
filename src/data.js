// Single source of truth for the portfolio. Every claim here is backed by a repo, a live link or the CV.
export const PROFILE = {
  name: "Shyam Gunturi",
  roles: ["AI engineer", "Full-stack developer", "Data & ML builder", "Product-minded UI designer"],
  location: "Middlesbrough, UK",
  email: "shyam9502772622@gmail.com",
  github: "https://github.com/shyamgunturi",
  linkedin: "https://www.linkedin.com/in/gunturi-shyam-659855205",
  summary:
    "MSc Computer Science (Advanced Practice) student at Teesside University, graduating September 2027. I build and ship working products end to end: AI features on real data, tested logic, accessible interfaces, and deployments people can actually open.",
};

export const PROJECTS = [
  {
    id: "lifeos", name: "LifeOS", tagline: "AI-powered personal productivity app", tags: ["ai", "fullstack"], featured: true,
    stack: ["Next.js", "TypeScript", "Supabase", "Gemini API", "Tailwind"],
    points: [
      "Tasks, calendar, finances, goals, documents and a job-application tracker in one installable web app.",
      "Nova, a voice assistant on the Google Gemini API that answers questions over your own data and creates tasks, expenses or applications from a spoken command.",
      "Supabase auth, PostgreSQL with row-level security and storage; WCAG AA contrast, keyboard shortcuts and a command palette.",
    ],
    live: "https://lifeos-omega-sable.vercel.app", repo: "https://github.com/shyamgunturi/lifeos", shot: null, accent: "#3b6cff",
  },
  {
    id: "foresee", name: "Foresee", tagline: "AI agent safety sandbox for databases", tags: ["ai", "data"], featured: true,
    stack: ["Python", "PostgreSQL", "Docker", "LLM tool calling", "pytest"],
    points: [
      "An LLM agent tries a database job in several isolated Postgres copies; deterministic checks, not AI, measure what each attempt destroyed.",
      "Only a verified-safe attempt is replayed on the live database, inside a locked transaction that rolls back if the result differs.",
      "First real test with Gemini: 1 attempt, no protected data lost. 31 automated tests on real PostgreSQL in CI; open source.",
    ],
    live: "https://github.com/shyamgunturi/foresee/blob/main/docs/foresee-explainer.mp4", liveLabel: "Watch explainer", repo: "https://github.com/shyamgunturi/foresee", shot: "foresee", accent: "#38f2ff",
  },
  {
    id: "wow", name: "World of Wheels", tagline: "3D vehicle explorer with an AI co-pilot", tags: ["ai", "frontend"], featured: true,
    stack: ["Three.js", "WebGL", "JavaScript", "Gemini API", "Web Speech API"],
    points: [
      "Real-time 3D showroom: spin a glTF concept car 360°, explode it into named parts, X-ray and repaint it; other vehicles are generated in code from lofted geometry.",
      "Encyclopedia of 119 brands and 3,166 model-year records from open data, with real photos loaded live from Wikimedia Commons and credited per licence.",
      "AXL, a voice co-pilot on Gemini that uses tool calling to drive the app, plus AI wallpapers generated from your own prompt.",
    ],
    live: "https://shyamgunturi.github.io/shyam/world-of-wheels/", repo: "https://github.com/shyamgunturi/shyam/tree/main/world-of-wheels", shot: "wow", accent: "#3be8ff",
  },
  {
    id: "estimata", name: "Estimata", tagline: "House-price prediction, end to end", tags: ["ai", "data", "fullstack"], featured: true,
    stack: ["Python", "scikit-learn", "Flask", "Vercel"],
    points: [
      "Gradient boosting on 20,640 California census areas: test R² 0.85, RMSE $44k, MAE $30k.",
      "Honest uncertainty: an empirical 80% error band, percentile and a warning near the dataset's price cap.",
      "Flask API on Vercel with what-if sensitivity, presets and a viridis map; pytest suite in CI.",
    ],
    live: "https://house-price-prediction-ten-omega.vercel.app", repo: "https://github.com/shyamgunturi/house-price-prediction", shot: "estimata", accent: "#c4f04d",
  },
  {
    id: "titanic", name: "Titanic Survival Lab", tagline: "Explainable ML in the browser", tags: ["ai", "data"], featured: true,
    stack: ["Python", "pandas", "scikit-learn", "JavaScript"],
    points: [
      "Logistic regression with engineered features: test accuracy 0.844, ROC AUC 0.871.",
      "Model exported to JavaScript and checked against scikit-learn to 1e-6, so predictions run instantly in the page.",
      "Per-feature explanations measured against the average passenger, with real passenger presets.",
    ],
    live: "https://shyamgunturi.github.io/exploratory-data-analysis-eda-on-titanic-dataset/", repo: "https://github.com/shyamgunturi/exploratory-data-analysis-eda-on-titanic-dataset", shot: "titanic", accent: "#d6a84f",
  },
  {
    id: "dose", name: "Dose Atlas", tagline: "Global COVID-19 vaccination explorer", tags: ["data"], featured: true,
    stack: ["Python", "pandas", "JavaScript", "SVG"],
    points: [
      "Reproducible pipeline turns Our World in Data's 196,000-row dataset into a compact weekly file for 217 countries.",
      "Replayable timeline, comparison chart, income-gap analysis and rankings that respect each country's last report.",
      "Tests check headline figures against the source CSV.",
    ],
    live: "https://shyamgunturi.github.io/cowin-web/", repo: "https://github.com/shyamgunturi/cowin-web", shot: "dose", accent: "#4cc9f0",
  },
  {
    id: "teammap", name: "Teammap", tagline: "Distributed-team map and meeting planner", tags: ["fullstack", "frontend"],
    stack: ["JavaScript", "SVG", "Intl API"],
    points: [
      "Hand-drawn SVG world map with a live day/night shadow computed from the sun's position.",
      "Distances from your postcode (haversine) and a daylight-saving-exact meeting planner with an availability heatmap.",
    ],
    live: "https://shyamgunturi.github.io/profile-location-web/", repo: "https://github.com/shyamgunturi/profile-location-web", shot: "teammap", accent: "#ff6b4a",
  },
  {
    id: "atelier", name: "Shyam Atelier", tagline: "Ring designer with transparent pricing", tags: ["frontend", "data"],
    stack: ["JavaScript", "SVG"],
    points: [
      "Weight from ring geometry and alloy density; price from spot metal prices, UK hallmarking rules and 20% VAT.",
      "Gold melt-value calculator and UK/US/EU ring-size converter.",
    ],
    live: "https://shyamgunturi.github.io/jewellery-web/", repo: "https://github.com/shyamgunturi/jewellery-web", shot: "atelier", accent: "#e8ab8f",
  },
  {
    id: "applyform", name: "Applyform", tagline: "Accessible multi-step application form", tags: ["frontend"],
    stack: ["JavaScript", "WCAG", "postcodes.io"],
    points: [
      "GOV.UK-style error summary, live UK postcode check, email typo suggestions and password strength.",
      "Autosave (never the password or CV) and a check-your-answers review step.",
    ],
    live: "https://shyamgunturi.github.io/form/", repo: "https://github.com/shyamgunturi/form", shot: "applyform", accent: "#5b2bd6",
  },
  {
    id: "saffron", name: "Saffron Run", tagline: "Food-delivery front end with honest fees", tags: ["frontend", "fullstack"],
    stack: ["JavaScript", "CSS"],
    points: [
      "Live opening hours (even past midnight), dish search, diet filters and a one-restaurant basket.",
      "Pricing in integer pence: minimum order, free delivery threshold, capped service fee, tips and collection mode.",
    ],
    live: "https://shyamgunturi.github.io/restaurant-webs/", repo: "https://github.com/shyamgunturi/restaurant-webs", shot: "saffron", accent: "#ffb627",
  },
  {
    id: "volt", name: "VOLT.", tagline: "Laptop store with compare and checkout", tags: ["frontend", "fullstack"],
    stack: ["JavaScript", "CSS"],
    points: ["Filters, side-by-side compare, promo codes, UK VAT-inclusive totals and postcode-validated checkout."],
    live: "https://shyamgunturi.github.io/e-commerce-web/", repo: "https://github.com/shyamgunturi/e-commerce-web", shot: "volt", accent: "#ff5a1f",
  },
  {
    id: "weather", name: "Weather Now", tagline: "Forecast, air quality and daylight", tags: ["frontend"],
    stack: ["JavaScript", "Open-Meteo API"],
    points: ["Hourly and daily forecasts, European AQI bands, daylight progress and themes that follow the conditions."],
    live: "https://shyamgunturi.github.io/weather/", repo: "https://github.com/shyamgunturi/weather", shot: "weather", accent: "#7cc4ff",
  },
  {
    id: "calc", name: "Calc/One", tagline: "Scientific calculator with a safe parser", tags: ["frontend"],
    stack: ["JavaScript"],
    points: ["Hand-written shunting-yard parser instead of eval(): correct precedence, degrees and radians, history tape."],
    live: "https://shyamgunturi.github.io/react-calculator/", repo: "https://github.com/shyamgunturi/react-calculator", shot: "calc", accent: "#ffb000",
  },
];

export const TIMELINE = [
  { when: "Sep 2025 – Sep 2027", what: "MSc Computer Science with Advanced Practice", where: "Teesside University, Middlesbrough", note: "Elected Computer Science Course Representative." },
  { when: "2025 – 2026", what: "Community Connect (team of 5)", where: "University group project", note: "Led backend integration for a location-based community events platform on Express and SQLite, deployed on Render." },
  { when: "Feb – Aug 2024", what: "UI/UX Design training", where: "Tech Mahindra Smart Academy", note: "User research, wireframing, prototyping and usability testing in Figma." },
  { when: "Oct – Dec 2022", what: "Data Analyst", where: "SportsPlus Software Technologies", note: "Data cleaning, reporting and analysis." },
  { when: "2019 – 2022", what: "BSc Computer Science", where: "Dr. B. R. Ambedkar College, India", note: "CGPA 7.89 / 10. Team leader on the final-year e-commerce project." },
];

export const SKILLS = {
  "AI & data": ["Python", "scikit-learn", "pandas", "NumPy", "Gemini API", "LLM agents & tool calling", "Prompt design", "RAG basics", "SQL"],
  "Full-stack": ["TypeScript", "JavaScript", "Next.js", "React", "Node.js", "Express", "Flask", "Supabase", "PostgreSQL"],
  "Craft": ["Testing (pytest, node:test)", "GitHub Actions CI", "Docker", "Vercel", "Accessibility (WCAG)", "Figma", "UI/UX"],
};

export const FILTERS = [["all", "All"], ["ai", "AI / ML"], ["data", "Data"], ["fullstack", "Full-stack"], ["frontend", "Frontend"]];
