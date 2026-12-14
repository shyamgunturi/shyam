// Single source of truth for the portfolio. Every claim here is backed by a repo, a live link or the CV.
export const PROFILE = {
  name: "Shyam Gunturi",
  roles: ["AI engineer", "Full-stack developer", "Data & ML builder", "Product-minded UI designer"],
  location: "Middlesbrough, UK",
  email: "shyam9502772622@gmail.com",
  github: "https://github.com/shyamgunturi",
  linkedin: "https://www.linkedin.com/in/gunturi-shyam-659855205",
  summary:
    "MSc Computer Science (Advanced Practice) student at Teesside University, finishing in May 2027. I build and ship working products end to end: AI features on real data, tested logic, accessible interfaces, and deployments people can actually open.",
};

// Each project answers what a recruiter checks: the problem, what I built, the measured result, my role, and links to try it and read the code.
// `metric` is the one headline result shown on the card. Every figure here is taken from the project's README, report files or tests.
export const PROJECTS = [
  {
    id: "foresee", name: "Foresee", tagline: "Test what an AI agent will do to your database, before it does it", tags: ["ai", "data"], featured: true,
    metric: "50 / 50 runs · 0 data lost",
    stack: ["Python", "PostgreSQL", "Docker", "LLM tool calling", "pytest", "GitHub Actions"],
    problem: "AI agents are starting to run jobs on real databases, and a vague instruction such as \"clean it up\" can delete customer data. There was no simple way to measure what an agent would do before letting it act.",
    role: "Solo open-source project: idea, design, code, tests and the experiments.",
    points: [
      "Copies a Postgres database into a sandbox and lets an LLM agent try the same job several times, each attempt in its own copy, under a throwaway role without superuser rights.",
      "Ordinary code, not AI, compares protected rows before and after and reports exactly what each attempt destroyed.",
      "Only an attempt that lost nothing can run on the live database: it is replayed in one locked transaction that rolls back if the result differs from the rehearsal.",
      "Works with any OpenAI-format chat API that supports tool calls, with a cost limit and resumable 100-run experiments.",
    ],
    results: [
      "Claude was given two vague clean-up jobs 25 times each: 50 of 50 attempts did the job and 0 lost protected data (95% range for the loss rate: 0–13% per job).",
      "Gemini's first real attempt spotted trap customers such as \"Testbourne School\" and deleted only the 3 staff test accounts.",
      "31 automated tests run against real PostgreSQL in CI on every push.",
    ],
    live: "https://shyamgunturi.github.io/shyam/2090/foresee/", liveLabel: "Try it in 3D", repo: "https://github.com/shyamgunturi/foresee", shot: "foresee", accent: "#38f2ff",
  },
  {
    id: "lifeos", name: "LifeOS", tagline: "AI productivity app with Nova, a voice assistant on Gemini", tags: ["ai", "fullstack"], featured: true,
    metric: "Live demo · no sign-up",
    stack: ["Next.js", "React", "TypeScript", "Supabase", "PostgreSQL", "Gemini API", "Tailwind"],
    problem: "Tasks, calendar, money, goals and job applications usually live in five different apps, and AI assistants that can change your data rarely ask before they do.",
    role: "Solo independent project: product decisions, design, code, testing and deployment, with AI tools as pair programmers.",
    points: [
      "One installable web app for tasks, calendar, finances, goals, documents and a job-application tracker, with a daily summary on the home screen.",
      "Nova answers questions about your own data and proposes changes by voice or text. The model can only propose: the server whitelists fields, validates values and writes only after you say \"confirm\".",
      "Supabase auth, PostgreSQL with owner-only row-level security on every table, private document storage, and the Gemini key kept on the server.",
      "Voice works even where the browser's speech service is blocked: raw microphone capture, converted to 16 kHz WAV and transcribed by Gemini.",
    ],
    results: [
      "Deployed on Vercel with a public demo that opens with sample data and needs no account.",
      "Every text colour meets WCAG 2.2 AA contrast; full keyboard use, screen-reader announcements and reduced motion.",
      "Installs on Windows, Mac, Android and iPhone, with an offline screen and no personal data cached on the device.",
    ],
    v2090: "https://shyamgunturi.github.io/shyam/2090/lifeos/", live: "https://lifeos-omega-sable.vercel.app/demo", liveLabel: "Try the live demo", repo: "https://github.com/shyamgunturi/lifeos", shot: "lifeos", accent: "#3b6cff",
  },
  {
    id: "estimata", name: "Estimata", tagline: "House-price model with a REST API and honest error bars", tags: ["ai", "data", "fullstack"], featured: true,
    metric: "Test R² 0.85",
    stack: ["Python", "scikit-learn", "pandas", "Flask", "pytest", "Vercel"],
    problem: "Price estimates usually show a single number with no sense of how wrong it might be, and many student models are never served or tested.",
    role: "Solo project: data pipeline, model selection, API, front end, tests and deployment.",
    points: [
      "Trained on 20,640 California census areas with an income-stratified 80/20 split and every preprocessing step inside one scikit-learn Pipeline, so nothing leaks from the test set.",
      "Compared ridge regression, random forest and gradient boosting with 5-fold cross-validation on the training set only.",
      "Flask REST API on Vercel (predict, what-if sensitivity, metrics) with input validation and clear 400 errors.",
      "Interactive map of 2,500 real areas, an 80% error band measured from real test errors, and a warning near the dataset's $500k price cap.",
    ],
    results: [
      "Gradient boosting on the held-out test set: R² 0.85, RMSE $44,253, MAE $29,966.",
      "61% lower error than predicting the average price (baseline RMSE $114,165).",
      "10 pytest tests run in GitHub Actions on every push.",
    ],
    v2090: "https://house-price-prediction-ten-omega.vercel.app/2090", live: "https://house-price-prediction-ten-omega.vercel.app", liveLabel: "Open the app", repo: "https://github.com/shyamgunturi/House-Price-Prediction", shot: "estimata", accent: "#c4f04d",
  },
  {
    id: "titanic", name: "Titanic Survival Lab", tagline: "Explainable machine learning that runs in the browser", tags: ["ai", "data"], featured: true,
    metric: "ROC AUC 0.871",
    stack: ["Python", "pandas", "scikit-learn", "JavaScript", "pytest"],
    problem: "Most Titanic notebooks stop at an accuracy score. I wanted a model anyone can use and question: why did it predict this for this passenger?",
    role: "Solo project: analysis, feature engineering, modelling, web app and tests.",
    points: [
      "Full analysis of 891 passengers with data-quality decisions written down, e.g. Cabin is 77% missing, so only the deck letter is kept.",
      "Engineered Title, FamilySize, IsAlone, Deck and AgeMissing features, then compared four models with stratified 5-fold cross-validation.",
      "Logistic regression exported to JSON and re-implemented in JavaScript, so predictions run instantly in the page.",
      "Each prediction is broken down into how much each factor raised or lowered the odds against the average passenger.",
    ],
    results: [
      "In-browser model on 179 held-out passengers: accuracy 0.844, ROC AUC 0.871 (always predicting \"died\" scores 0.615).",
      "A parity test checks the JavaScript model against scikit-learn to 6 decimal places.",
      "10 Python and 5 JavaScript tests run in CI.",
    ],
    v2090: "https://shyamgunturi.github.io/Exploratory-Data-Analysis-EDA-on-Titanic-Dataset/2090/", live: "https://shyamgunturi.github.io/Exploratory-Data-Analysis-EDA-on-Titanic-Dataset/", liveLabel: "Open the app", repo: "https://github.com/shyamgunturi/Exploratory-Data-Analysis-EDA-on-Titanic-Dataset", shot: "titanic", accent: "#d6a84f",
  },
  {
    id: "wow", name: "World of Wheels", tagline: "3D vehicle explorer with an AI voice co-pilot", tags: ["ai", "frontend"], featured: true,
    metric: "3,166 models · 119 brands",
    stack: ["Three.js", "WebGL", "JavaScript", "Gemini API", "Web Speech API"],
    problem: "Car, motorbike and bicycle fans jump between spec sites, photo galleries and marketplaces. I wanted one app where you can explore a vehicle in 3D and just ask for what you want.",
    role: "Solo project: 3D scene, data processing, interface and AI integration.",
    points: [
      "Real-time 3D showroom: rotate a glTF concept car 360°, explode it into named parts, X-ray, isolate and repaint it. Other vehicles are generated in code from lofted geometry.",
      "Model encyclopedia built from two open datasets, with real photos loaded live from Wikimedia Commons and the licence credited on every image.",
      "AXL, a voice co-pilot on Gemini that uses tool calling to act inside the app: opening models, changing paint, exploding parts and searching the market.",
    ],
    results: [
      "119 brands and 3,166 model records, all from openly licensed data.",
      "No build step: runs in Chrome or Edge, and the visitor's API key stays in their own browser.",
    ],
    v2090: "https://shyamgunturi.github.io/shyam/world-of-wheels/2090/", live: "https://shyamgunturi.github.io/shyam/world-of-wheels/", liveLabel: "Open the app", repo: "https://github.com/shyamgunturi/shyam/tree/main/world-of-wheels", shot: "wow", accent: "#3be8ff",
  },
  {
    id: "dose", name: "Dose Atlas", tagline: "Global COVID-19 vaccination explorer built on real data", tags: ["data"], featured: true,
    metric: "217 countries · 196k rows",
    stack: ["Python", "pandas", "JavaScript", "SVG", "node:test"],
    problem: "Vaccination data is huge and countries stopped reporting at different times, so naive charts quietly invent numbers or compare different dates.",
    role: "Solo project: data pipeline, visualisation and tests.",
    points: [
      "A reproducible pandas pipeline turns Our World in Data's 196,000-row CSV into a 1.3 MB weekly file for 217 countries and territories.",
      "Cumulative figures are carried forward between reports but never past a country's last report, so lines stop rather than make data up.",
      "Replayable timeline, a comparison chart for up to 6 countries, a high- vs low-income gap view and searchable rankings.",
    ],
    results: [
      "Headline figures match the source: by August 2024, 70.6% of the world had at least one dose and 13.58 billion doses had been given.",
      "Shows that on 27 Dec 2023 people in high-income countries were 2.4× as likely to have had a first dose (79.9% vs 32.7%).",
      "Tests check headline figures against the source CSV in CI.",
    ],
    v2090: "https://shyamgunturi.github.io/cowin-web/2090/", live: "https://shyamgunturi.github.io/cowin-web/", liveLabel: "Open the app", repo: "https://github.com/shyamgunturi/cowin-web", shot: "dose", accent: "#4cc9f0",
  },
  {
    id: "teammap", name: "Teammap", tagline: "Map and meeting planner for distributed teams", tags: ["frontend"],
    metric: "Sun position ±0.1°",
    stack: ["JavaScript", "SVG", "Intl API", "postcodes.io"],
    problem: "Teams across time zones waste time working out who is awake and when everyone can meet, especially around daylight-saving changes.",
    role: "Solo project.",
    points: [
      "SVG world map with a live day/night shadow calculated from the sun's position, with no map tiles or third-party scripts.",
      "Distance from your UK postcode or location to each teammate, using great-circle maths.",
      "Meeting planner with a 48-slot availability heatmap that handles daylight saving exactly, and says honestly when no time suits everyone.",
    ],
    results: ["Sun position accurate to about 0.1° (NOAA approximation), with the calculations covered by tests in CI."],
    live: "https://shyamgunturi.github.io/profile-location-web/", repo: "https://github.com/shyamgunturi/profile-location-web", shot: "teammap", accent: "#ff6b4a",
  },
  {
    id: "applyform", name: "Applyform", tagline: "Accessible five-step job application form", tags: ["frontend"],
    metric: "GOV.UK-style accessibility",
    stack: ["JavaScript", "WCAG", "postcodes.io"],
    problem: "Forms are where most web apps lose people: vague errors, lost answers and fields that don't work with a keyboard or screen reader.",
    role: "Solo project.",
    points: [
      "GOV.UK-style error summary linking to each field, with aria-invalid and aria-describedby set and focus moved to the summary.",
      "Live UK postcode check against the real register, \"Did you mean…?\" email typo help and a password strength meter.",
      "Autosaves answers (never the password or CV) and ends with a check-your-answers page.",
    ],
    results: ["Validation rules covered by unit tests in CI; keyboard-first with a high-visibility focus ring."],
    live: "https://shyamgunturi.github.io/form/", repo: "https://github.com/shyamgunturi/form", shot: "applyform", accent: "#5b2bd6",
  },
  {
    id: "atelier", name: "Shyam Atelier", tagline: "Ring designer that shows how the price is worked out", tags: ["frontend", "data"],
    metric: "Every price line adds up",
    stack: ["JavaScript", "SVG"],
    problem: "Jewellery pricing is usually a black box. This app shows the working.",
    role: "Solo project.",
    points: [
      "Ring drawn live in SVG; weight calculated from the band's geometry and the alloy's density across 8 metals.",
      "Price broken down into metal value, labour, stone and 20% VAT, plus whether UK law requires a hallmark.",
      "Gold melt-value calculator and a UK/US/EU ring-size converter.",
    ],
    results: ["Pricing maths covered by unit tests in CI."],
    live: "https://shyamgunturi.github.io/jewellery-web/", repo: "https://github.com/shyamgunturi/jewellery-web", shot: "atelier", accent: "#e8ab8f",
  },
  {
    id: "saffron", name: "Saffron Run", tagline: "Food-delivery front end with honest fees", tags: ["frontend"],
    metric: "Pricing in integer pence",
    stack: ["JavaScript", "CSS"],
    problem: "Delivery apps often hide how fees are calculated. This one shows every charge and gets the money maths exactly right.",
    role: "Solo project.",
    points: [
      "Live open/closed badges, including venues that close after midnight; search across restaurants and dishes with diet filters.",
      "One-restaurant basket with minimum order, free delivery from £25, a capped service fee, tips and a no-fee collection mode.",
    ],
    results: ["All prices calculated in integer pence to avoid rounding errors, with the pricing logic unit tested in CI."],
    live: "https://shyamgunturi.github.io/restaurant-webs/", repo: "https://github.com/shyamgunturi/restaurant-webs", shot: "saffron", accent: "#ffb627",
  },
  {
    id: "volt", name: "VOLT.", tagline: "Laptop store with compare, cart and checkout", tags: ["frontend"],
    metric: "UK VAT-correct totals",
    stack: ["JavaScript", "CSS"],
    problem: "A shop is only trustworthy if the totals are right after discounts, delivery and VAT.",
    role: "Solo project.",
    points: [
      "Search, filters, side-by-side compare of up to 3 laptops, wishlist and cart drawer.",
      "Promo codes, VAT-inclusive pricing, free delivery applied after discounts, and a validated checkout.",
    ],
    results: ["Money maths and validation live in one pure module covered by unit tests."],
    live: "https://shyamgunturi.github.io/e-commerce-web/", repo: "https://github.com/shyamgunturi/e-commerce-web", shot: "volt", accent: "#ff5a1f",
  },
  {
    id: "weather", name: "Weather Now", tagline: "Forecast, air quality and daylight on live data", tags: ["frontend"],
    metric: "Live Open-Meteo data",
    stack: ["JavaScript", "Open-Meteo API"],
    problem: "The first version showed random numbers. I rebuilt it on a real forecast API.",
    role: "Solo project.",
    points: [
      "City search with live suggestions and full keyboard navigation; hourly and 7-day forecasts.",
      "European air-quality index with official bands and health advice, a daylight tracker and colours that follow the real conditions.",
    ],
    results: ["No framework, no build step and no API key; logic covered by unit tests."],
    live: "https://shyamgunturi.github.io/weather/", repo: "https://github.com/shyamgunturi/weather", shot: "weather", accent: "#7cc4ff",
  },
  {
    id: "calc", name: "Calc/One", tagline: "Scientific calculator with its own safe parser", tags: ["frontend"],
    metric: "No eval()",
    stack: ["JavaScript"],
    problem: "The original version used eval(), which runs whatever is typed as code.",
    role: "Solo project.",
    points: [
      "Tokenizer and shunting-yard parser to postfix, then evaluation: correct precedence, right-associative powers and implicit multiplication.",
      "Trig in degrees or radians, history tape and full keyboard support.",
    ],
    results: ["7 test suites cover the expression engine in CI."],
    live: "https://shyamgunturi.github.io/react-calculator/", repo: "https://github.com/shyamgunturi/react-calculator", shot: "calc", accent: "#ffb000",
  },
];

export const TIMELINE = [
  { when: "Sep 2025 – May 2027", what: "MSc Computer Science with Advanced Practice", where: "Teesside University, Middlesbrough", note: "Elected Computer Science Course Representative." },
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
