import type { TutorialContent } from "./types";

export const tutorialEn: TutorialContent = {
  title: "How to use this tool",
  intro:
    "Written for somebody who has never touched an API key. Follow it top to bottom and you will have both keys and your first piece of research in about fifteen minutes.",
  contentsLabel: "On this page",

  sections: [
    {
      id: "what",
      title: "What this tool does",
      blocks: [
        {
          kind: "p",
          text: "You give it a keyword. Before it writes anything, it goes and reads the ten pages that already win that keyword on Google, and works out what kind of page they are.",
        },
        {
          kind: "p",
          text: "That last part is the point. If you plan to write an article, but Google is only ranking directories and booking sites for that keyword, an article is going to lose no matter how good it is. The tool tells you that before you spend the afternoon writing.",
        },
        { kind: "steps", items: [
          "You enter a keyword, a country, the kind of content you want, and a language.",
          "It fetches the top ten organic results for that keyword in that country.",
          "It opens each page and reads it.",
          "It decides what kind of page each one is: article, directory, forum, video, and so on.",
          "It scores how well your chosen format fits that set of results.",
          "It stops and shows you the score. You decide whether to continue.",
          "If you continue, it writes the brief, then the outline, then the draft, then audits the draft and fixes what it finds.",
        ]},
        {
          kind: "p",
          text: "What it does not do: it does not publish anywhere, it does not track your rankings over time, and it does not sell you search volume numbers. It reads what is winning right now and helps you write something better.",
        },
      ],
    },

    {
      id: "before-you-start",
      title: "What you need before starting",
      blocks: [
        {
          kind: "p",
          text: "Two API keys. Both have a free tier, and you will not be asked for a card for either of them. An API key is just a long password that lets this tool talk to another service on your behalf.",
        },
        {
          kind: "table",
          head: ["Key", "What it does", "Cost"],
          rows: [
            ["Serper", "Fetches the Google results for your keyword", "2,500 searches free"],
            ["NVIDIA", "Runs the AI that reads, analyses and writes", "Free tier, no card"],
          ],
        },
        {
          kind: "note",
          tone: "positive",
          text: "The keys are yours. They are encrypted and stored against your account, used only for your own jobs, and never shown back to you or to anyone else after you save them. Nobody else can spend your allowance, and you cannot spend anyone else's.",
        },
      ],
    },

    {
      id: "serper-key",
      title: "Getting the Serper key",
      blocks: [
        {
          kind: "p",
          text: "This is the one that fetches Google results, and it is worth knowing why it is needed at all. Google cannot simply be read by a program: it now requires JavaScript, so a plain request gets a page with no results in it. The free alternatives do not work either. Bing deliberately returns rubbish to anything that is not a browser, and on most Indonesian connections DuckDuckGo is intercepted by Internet Positif, so the request never arrives. Serper is a service that does the fetching properly and hands back clean results.",
        },
        { kind: "steps", items: [
          "Open serper.dev and press Sign up.",
          "Sign in with your Google account. There is no form to fill in.",
          "The dashboard opens with your API key already visible at the top.",
          "Click it to copy.",
        ]},
        {
          kind: "p",
          text: "Open {serper} in a new tab and do that now.",
          links: { serper: { href: "https://serper.dev", label: "serper.dev", external: true } },
        },
        {
          kind: "p",
          text: "You get 2,500 free searches. One research job spends one of them, so that is 2,500 keywords before you have to think about paying.",
        },
      ],
    },

    {
      id: "nvidia-key",
      title: "Getting the NVIDIA key",
      blocks: [
        {
          kind: "p",
          text: "This one runs the AI: reading the competitor pages, working out the intent behind them, and writing your brief, outline and draft.",
        },
        { kind: "steps", items: [
          "Open build.nvidia.com.",
          "Press Login at the top right and create an account, or sign in with Google.",
          "Pick any model from the catalogue, for example Nemotron.",
          "On the model page, press Get API Key, then Generate Key.",
          "Copy the key. It starts with nvapi- and is only shown once, so paste it somewhere safe straight away.",
        ]},
        {
          kind: "p",
          text: "Open {nvidia} in a new tab.",
          links: {
            nvidia: { href: "https://build.nvidia.com/", label: "build.nvidia.com", external: true },
          },
        },
        {
          kind: "video",
          url: "https://www.youtube.com/watch?v=_WwNcwrp8sM",
          title: "Video walkthrough of getting the NVIDIA key",
          note: "In English. The written steps above cover exactly the same ground, so you do not need it.",
          action: "Watch on YouTube",
        },
        {
          kind: "note",
          tone: "caution",
          text: "The free tier allows one request at a time. When the tool sends a second one it gets refused with an error called 429, which just means too many requests. This is normal and expected. The tool queues and retries on its own rather than failing, which is why some steps sit there for a minute or two.",
        },
      ],
    },

    {
      id: "paste-keys",
      title: "Where each key goes",
      blocks: [
        {
          kind: "p",
          text: "Open {settings}. Both keys go on that one page.",
          links: { settings: { href: "/settings", label: "Settings" } },
        },
        {
          kind: "table",
          head: ["Your key", "Where it goes"],
          rows: [
            ["Serper key", "Under SERP provider, in the field called Serper.dev API key"],
            ["NVIDIA key", "Under AI provider, choose OpenAI-compatible endpoint, pick the NVIDIA NIM preset, then paste into API key"],
          ],
        },
        {
          kind: "p",
          text: "Press Save, then press Test connection and wait. A free tier can take up to a minute to answer the first time, so a pause is not a failure. When it works you get a green line naming the model that replied.",
        },
        {
          kind: "note",
          tone: "caution",
          text: "The NVIDIA preset fills in the base URL and the models for you. If you ever type a base URL by hand, it has to end in /v1, because the tool adds the rest of the address itself.",
        },
      ],
    },

    {
      id: "models",
      title: "Which models to use",
      blocks: [
        {
          kind: "p",
          text: "The preset already picks the right ones. This section explains why, in case you are tempted to change them.",
        },
        {
          kind: "table",
          head: ["Model", "Speed", "Use"],
          rows: [
            ["nvidia/nemotron-3.5-lightning-30b-a3b", "A few seconds", "Classifying pages and reading competitors"],
            ["nvidia/nemotron-3-super-120b-a12b", "A few seconds", "The brief, outline and writing"],
            ["moonshotai/kimi-k3", "About two minutes per call", "Available, but throttled hard"],
          ],
        },
        {
          kind: "p",
          text: "Kimi K3 writes better prose. On the free plan it is also rate limited to the point of being unusable: it refuses almost immediately and every call queues for around two minutes. A job that takes nine minutes on Nemotron can take over an hour on Kimi. Start with the preset.",
        },
        {
          kind: "note",
          tone: "caution",
          text: "The free models write serviceable Indonesian but they do make word level mistakes. Read the output before you publish it. The structure, the tables and the FAQ will be right; individual words sometimes are not.",
        },
      ],
    },

    {
      id: "first-job",
      title: "Running your first job",
      blocks: [
        {
          kind: "p",
          text: "Go to the start page and fill in five things.",
        },
        {
          kind: "definitions",
          items: [
            { term: "Target keyword", detail: "What somebody would actually type into Google. Use a real phrase, not a single broad word." },
            { term: "Target country", detail: "Which Google to read. Results for Indonesia and for the United States are completely different pages." },
            { term: "Content language", detail: "The language your content gets written in. This is separate from the language of the interface." },
            { term: "Content type", detail: "The kind of page you intend to publish: article, landing page, YouTube description, forum post, Instagram or TikTok caption." },
            { term: "How far to run", detail: "Where the tool should stop. If you only need a brief, ask for a brief and do not wait for a draft." },
          ],
        },
        {
          kind: "p",
          text: "Press Analyze search results. The page shows each step as it happens. It updates on its own, so you can close the tab and come back later; the work carries on in the background.",
        },
      ],
    },

    {
      id: "reading-the-score",
      title: "Reading the fit score",
      blocks: [
        {
          kind: "p",
          text: "This is the number the whole tool exists to produce, so it is worth understanding properly.",
        },
        {
          kind: "p",
          text: "Every position on the first page of Google carries a fixed weight. Rank 1 counts for 20 percent, all the way down to rank 10 at 2.5 percent. If the page at that rank is the same kind of content you want to make, its weight is added. If it is a different kind, its weight is subtracted.",
        },
        {
          kind: "table",
          head: ["Rank", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"],
          rows: [["Weight", "20%", "17.5%", "15%", "12.5%", "10%", "7.5%", "6.25%", "5%", "3.75%", "2.5%"]],
        },
        {
          kind: "p",
          text: "So the score runs from minus 100 to plus 100. A worked example: you chose Article, ranks 1 to 5 are articles, rank 6 is a forum, ranks 7 to 10 are directories. You gain 20 plus 17.5 plus 15 plus 12.5 plus 10, and lose 7.5 plus 6.25 plus 5 plus 3.75 plus 2.5. That is 75 minus 25, so 50 percent.",
        },
        {
          kind: "p",
          text: "No AI is involved in that arithmetic. It is fixed, and it is shown to you row by row so you can check it yourself.",
        },
        {
          kind: "definitions",
          items: [
            { term: "Above 50", detail: "Google is clearly rewarding your format for this keyword. Go ahead." },
            { term: "Between 0 and 50", detail: "Mixed. Look at which format the tool recommends instead, and at the distribution bars. Often a different content type is the easier win." },
            { term: "Below 0", detail: "The results are telling you a different kind of page wins here. Writing your format anyway is a deliberate bet, not an oversight." },
          ],
        },
        {
          kind: "p",
          text: "Underneath the score you also get the search intent and the user intent, with a confidence figure showing how consistently the ranking pages agree. That tells you what the reader is actually trying to do, which is what the content has to satisfy.",
        },
      ],
    },

    {
      id: "depth",
      title: "What each depth gives you",
      blocks: [
        {
          kind: "table",
          head: ["Choice", "What you get", "Roughly"],
          rows: [
            ["Brief only", "Competitor findings and the full SEO brief", "Fastest"],
            ["Brief and outline", "Adds a section by section outline", "A little longer"],
            ["Brief, outline and draft", "Adds the first draft, with no audit", "Longer"],
            ["Full content with SEO QA and polish", "Everything, then the draft is audited and corrected", "Longest"],
          ],
        },
        {
          kind: "p",
          text: "You are not locked in. Finish at Brief only, look at it, and if you want to carry on there is a panel on the job page that adds the outline or the draft without redoing anything you already have.",
        },
        {
          kind: "note",
          tone: "positive",
          text: "Continuing reuses what is already there, including anything you edited by hand. It never overwrites work you have corrected.",
        },
      ],
    },

    {
      id: "editing",
      title: "Editing and saving",
      blocks: [
        {
          kind: "p",
          text: "Every result is yours to change. The brief and the outline are edited field by field: every piece of text can be rewritten, every list item removed or added, and outline sections moved up and down.",
        },
        {
          kind: "p",
          text: "The draft and the final content open in a writing editor, with the title, meta title, meta description and slug in their own fields above it.",
        },
        {
          kind: "p",
          text: "The important part: what you save is what the next step reads. If you correct the outline and then ask for the draft, the draft is written from your version, not the model's.",
        },
        {
          kind: "p",
          text: "The copy button on each result gives you clean formatting that pastes properly into Google Docs, WordPress or Notion, with the headings and tables intact. Delete removes one result only, so deleting a draft keeps the brief and outline and you can rewrite without researching again.",
        },
      ],
    },

    {
      id: "troubleshooting",
      title: "When something goes wrong",
      blocks: [
        {
          kind: "definitions",
          items: [
            {
              term: "No search provider is set up yet",
              detail: "Your Serper key is missing or was not saved. Open Settings, paste it under Serper.dev API key, and press Save. Or open the section on the start page that lets you paste the ranking URLs yourself.",
            },
            {
              term: "No AI provider is set up yet",
              detail: "Your NVIDIA key is missing. Open Settings, choose the OpenAI-compatible endpoint with the NVIDIA preset, paste the key, Save, then Test connection.",
            },
            {
              term: "The endpoint is rate limiting, or a step sits still for minutes",
              detail: "This is the free tier allowing one request at a time. The tool waits and retries on its own. If it says the model is rate limited on this plan, switch the strategy model back to the preset one.",
            },
            {
              term: "Some pages could not be read",
              detail: "Sites like TripAdvisor block automated readers, and some build their pages with JavaScript. Those pages are still classified from their search listing and still count in the score, so the number stays honest. If many fail, a Firecrawl key in Settings can rescue them.",
            },
            {
              term: "The response was cut off",
              detail: "The model ran out of room mid answer. The tool retries with a bigger allowance on its own. If it still fails, ask for a shorter content type or a shallower depth.",
            },
            {
              term: "The server restarted while this job was running",
              detail: "The job stopped partway. Everything finished before that point was kept, so press the continue button and it picks up from there rather than starting over.",
            },
            {
              term: "Test connection asks for a Workspace ID",
              detail: "This only happens with certain Anthropic keys, not NVIDIA ones. Open the Anthropic console, go to Settings then Workspaces, click your workspace, and copy the wrkspc- id out of the address bar.",
            },
          ],
        },
      ],
    },

    {
      id: "support",
      title: "Supporting this tool",
      blocks: [
        {
          kind: "p",
          text: "This is free, and it runs on your own API keys, so using it costs the person who built it nothing. If it saved you an afternoon, there are two ways to say thanks. Both links are in the footer of every page as well.",
        },
      ],
    },
  ],
};
