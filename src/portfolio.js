export const intro = {
  heading: "Hi, I’m Gustavo",
  lines: [
    "I build data products and AI tools at Salesforce.",
    "After hours, I DJ and follow Liverpool.",
  ],
};
export const headings = ["Work", "Side Projects", "Interests"];
export const work = [
  {
    company: "Giant Spoon",
    logo: "giant",
    date: "Jun – Aug 2022",
    role: "Data Analytics Intern",
    title: "What changed this week?",
    body: "I kept weekly dashboards running for three clients in BigQuery and Google Data Studio. I turned the trends into six presentations, my first practice in explaining what a change in the numbers actually meant.",
  },
  {
    company: "Kyndryl",
    logo: "kyndryl",
    date: "May – Aug 2023",
    role: "Data Science Intern",
    title: "Learning across locations",
    body: "I explored how a nonprofit could train models across multiple sites while keeping data at each location. I built two federated learning models, compared seven algorithms and walked a customer through the approach.",
  },
  {
    company: "Salesforce",
    logo: "salesforce",
    date: "May – Aug 2024",
    role: "Data Science Intern",
    title: "From Salesforce to Sheets",
    body: "I connected Salesforce metadata to Google Sheets and automated four workflows. People could keep using a familiar spreadsheet while spending half as much time entering data by hand.",
  },
  {
    company: "GSD&M",
    logo: "gsdm",
    date: "Jan – Mar 2025",
    role: "Analytics Assistant",
    title: "Getting reports out faster",
    body: "I built a Power BI dashboard and automated the pipeline behind it, improving reporting efficiency by 75%. I also compared three approaches to forecasting marketing performance.",
  },
  {
    company: "Salesforce",
    logo: "salesforce",
    date: "Jun 2025 – Present",
    role: "Data Analytics Associate · Enterprise Data Governance",
    featured: true,
    topics: [
      {
        label: "Data products",
        title: "Data as a product",
        body: "A table can be up to date and still give AI the wrong answer. I lead data product governance at Salesforce. I built a framework to check ownership, documentation, quality and platform maturity, with a separate check for AI use.",
      },
      {
        label: "Semantic evaluation",
        title: "Who counts as active?",
        body: "An AI answer can add up perfectly and still count the wrong people. I worked with engineers to test answers against business definitions. Try changing “active” for these 100 fictional accounts.",
        sample: true,
      },
      {
        label: "Conversational analytics",
        title: "What went into that answer?",
        body: "When someone asks a question in plain English, the definition a model chooses can change the result. I worked on ways to score those choices so people can judge the answers they get.",
      },
    ],
  },
];
export const projects = [
  {
    label: "Kin",
    type: "Garmin watch face",
    name: "Kin for Garmin",
    notes: [
      "I wanted a personal photo on my watch and the time at a glance. I had 390 pixels across to fit both, plus the weather and my daily stats.",
      "I gave the clock the most space. In low power, the photo and stats disappear. The dim clock and date shift slightly each minute to protect the display.",
      "I tested both modes in the Forerunner 165 Music simulator and fixed clipped text, then checked the minute-by-minute updates.",
    ],
  },
  {
    label: "Coffee",
    type: "Demand forecasting",
    name: "The morning rush",
    notes: [
      "How much demand should a coffee shop plan for? I explored the sales patterns of three shops in New York City.",
      "I built time-based features in R and looked at the differences between the shops before fitting forecasts.",
      "I used the fable package to make forecasts with exponential smoothing and ARIMA models.",
    ],
  },
  {
    label: "Media",
    type: "Marketing mix",
    name: "Where would $10M go?",
    notes: [
      "I simulated a $10 million marketing budget and asked how to split it across campaigns.",
      "I explored historical performance and modeled the relationship between spending and revenue with Python and scikit-learn.",
      "I used Gurobi to turn those predictions into a proposed budget allocation for future campaigns.",
    ],
  },
  {
    label: "GC–04",
    type: "Interactive portfolio",
    name: "This mixer",
    notes: [
      "I wanted you to learn how I think by playing with something I built. A DJ mixer felt like the right place to start.",
      "I separated the three portfolio pads from the four audio channels. The knobs and faders control sound, and each pad opens a different instrument.",
      "Three.js draws the case and controls. Web Audio handles the sound. If your browser can’t run the 3D view, a canvas version takes over.",
    ],
    url: "https://github.com/gustavokchavez/gustavo-portfolio",
  },
];
export const interests = [
  {
    title: "Behind the decks",
    label: "DJing",
    body: "I love DJing and electronic music. The part I kept coming back to while building this site was the feel of a mixer. Try the four house tracks in Mix + FX.",
  },
  {
    title: "Max Styler & Odd Mob",
    label: "On repeat",
    body: "Two artists I keep coming back to when I’m digging for music.",
  },
  {
    title: "Liverpool FC",
    label: "Soccer",
    body: "Soccer is one of my favorite things outside work. Liverpool is my club.",
  },
  {
    title: "Texas football",
    label: "Game day",
    body: "I went to the University of Texas at Austin. I’m still in the stands on Saturdays as a Longhorns season ticket holder.",
  },
];
