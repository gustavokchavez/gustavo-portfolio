export const intro = {
  heading: "Hi, I’m Gustavo",
  lines: [
    "I lead data product governance at Salesforce.",
    "I also DJ, so I built a mixer you can play.",
  ],
};
export const headings = ["Work", "Side Projects", "Interests"];
export const work = [
  {
    company: "Giant Spoon",
    logo: "giant",
    date: "Jun – Aug 2022",
    role: "Data Analytics Intern",
    title: "Weekly campaign reporting",
    body: "I maintained weekly dashboards for three clients in BigQuery and Google Data Studio. I cleaned the data and turned the findings into six client presentations.",
  },
  {
    company: "Kyndryl",
    logo: "kyndryl",
    date: "May – Aug 2023",
    role: "Data Science Intern",
    title: "Federated learning",
    body: "I built two federated learning models for a medical nonprofit and compared seven algorithms. Federated learning lets each site train a shared model while keeping its own data local.",
  },
  {
    company: "Salesforce",
    logo: "salesforce",
    date: "May – Aug 2024",
    role: "Data Science Intern",
    title: "Automating metadata updates",
    body: "I connected Salesforce metadata to Google Sheets and automated four workflows. People could keep using a familiar spreadsheet while spending half as much time entering data by hand.",
  },
  {
    company: "GSD&M",
    logo: "gsdm",
    date: "Jan – Mar 2025",
    role: "Analytics Assistant",
    title: "Marketing analytics",
    body: "I built a Power BI dashboard and automated the pipeline behind it, improving reporting efficiency by 75%. I also compared three approaches to forecasting marketing performance.",
  },
  {
    company: "Salesforce",
    logo: "salesforce",
    date: "Jun 2025 – Present",
    role: "Data Analytics Associate · Enterprise Data Governance",
    featured: true,
    summary:
      "I lead Data as a Product governance and semantic evaluations. I set standards for the data we give AI and test whether its answers match how our business works.",
    topics: [
      {
        label: "Lifecycle",
        title: "Governance as code",
        body: "I work with engineers and data owners to define four review gates in the data product lifecycle. I translate ownership, classification and quality policies into dbt and CI/CD test requirements that vary with each product’s risk.",
      },
      {
        label: "Quality",
        title: "Data quality & observability",
        body: "I define what teams should monitor in Monte Carlo. I also built tools that let people ask questions in Slack and Linear about where data came from and whether it passed quality checks.",
      },
      {
        label: "AI readiness",
        title: "Is this data ready for AI?",
        body: "I designed 24 rubrics to measure data product maturity. A separate AI readiness check weighs data quality, documentation, ownership and the maturity of the underlying platform.",
      },
      {
        label: "Semantic evals",
        title: "Can we trust conversational analytics?",
        body: "For Salesforce Enterprise Intelligence, I work with engineers to test Claude’s answers to business questions. We define metadata checks and scoring rules for an AI judge to assess whether Claude applied the right business definitions.",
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
function photo(name, alt, focus = "50%") {
  const path = "/photos/" + name;
  return { src: path + ".webp", thumb: path + "-small.webp", alt, focus };
}

export const interests = [
  {
    label: "DJing",
    body: "Currently listening to indie dance and tech house.",
    stamp: "DJ",
    link: {
      name: "Spotify",
      url: "https://open.spotify.com/user/gustavokchavez",
    },
    album: "Concert photos",
    photos: [
      photo(
        "concerts/mirrorball",
        "Light scatters from a mirror ball above the Franky Rizardo stage.",
        "59%",
      ),
      photo(
        "concerts/red-lasers",
        "Red lasers fan out above the crowd between white spotlights.",
        "70%",
      ),
      photo(
        "concerts/blue-haze",
        "Hands reach up through blue haze under a disco ball.",
        "70%",
      ),
      photo(
        "concerts/yellow-beam",
        "A yellow beam cuts across the DJ booth as a DJ leans over the mixer.",
        "66%",
      ),
      photo(
        "concerts/red-haze",
        "Phones rise in front of the Max Styler stage screen in red haze.",
      ),
      photo(
        "concerts/violet-lights",
        "Violet ceiling lights meet above a DJ and a black-and-white video screen.",
      ),
      photo(
        "concerts/orange-flowers",
        "A DJ plays in front of a projection of a face framed by orange flowers.",
      ),
      photo(
        "concerts/chrome-hands",
        "Giant chrome hands hang over two DJs against black-and-white visuals.",
      ),
      photo(
        "concerts/red-hands",
        "The suspended hands and the entire crowd glow red.",
      ),
      photo(
        "concerts/raised-hands",
        "A DJ and the crowd raise their hands in front of the Dom Dolla sign.",
      ),
      photo(
        "concerts/spotlight",
        "A performer in a red beanie stands under a single white spotlight.",
      ),
    ],
  },
  {
    label: "Soccer",
    body: "Liverpool FC",
    stamp: "LFC",
    photos: [
      photo(
        "soccer-at-dusk",
        "A player in a yellow training vest runs toward the ball at dusk.",
        "72%",
      ),
    ],
  },
  {
    label: "Texas football",
    body: "UT Austin alum and Longhorns season ticket holder.",
    stamp: "UT",
    photos: [
      photo(
        "texas-under-the-lights",
        "Fans raise their horns as the Longhorns line up under the stadium lights.",
        "86%",
      ),
      photo(
        "texas-field",
        "Fans in burnt orange fill the field at Darrell K Royal–Texas Memorial Stadium.",
        "56%",
      ),
      photo(
        "texas-graduation",
        "Seven graduates in stoles line up on the football field in an empty stadium.",
        "70%",
      ),
    ],
  },
  {
    label: "Running",
    body: "Training for my first marathon in Los Angeles on March 7, 2027.",
    stamp: "26.2",
    link: { name: "Strava", url: "https://www.strava.com/athletes/128219477" },
    album: "Running in Austin",
    photos: [
      photo(
        "cap10k",
        "A runner in a tan cap passes a railway bridge on the wet Cap10K course.",
        "16%",
      ),
      photo(
        "austin-medal",
        "A runner holds up a finisher’s medal on Congress Avenue with the Texas Capitol behind him.",
        "75%",
      ),
      photo(
        "post-race",
        "A runner shows off a medal beneath the trees after the race.",
        "49%",
      ),
      photo(
        "austin-skyline",
        "Downtown Austin and the bridge reflected in Lady Bird Lake.",
        "75%",
      ),
    ],
  },
];
