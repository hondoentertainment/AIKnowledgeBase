/**
 * AI Knowledge Hub — Learning paths
 * Each goal is a ladder of catalog items in order, each with one thing to do.
 * Starting level decides where on the ladder you begin; pace splits it into weeks.
 * The page itself is in path-page.js. Depends: data.js, profiles.js
 */
(function () {
  const CATEGORIES = ["tools", "knowledge", "podcasts", "youtube", "training", "dailyWatch", "bleedingEdge"];
  const LEVELS = { 1: "New to this", 2: "Some experience", 3: "Experienced" };
  const SWAP_TASK = "Try it for 20 minutes and write down one thing you will reuse.";

  /*
   * Steps are [level, category, title, what to do]. Titles must match data.js.
   * `tags` rank the replacements offered by "Swap".
   */
  const GOALS = {
    everyday: {
      label: "Use AI at work every day",
      blurb: "Write, research and get through routine work faster.",
      tags: ["Productivity", "Writing", "Prompt Engineering", "Assistant", "Automation", "Notes", "Research", "Search"],
      steps: [
        [1, "training", "Google AI Essentials", "Finish the first module and list three tasks from your week that AI could help with."],
        [1, "tools", "ChatGPT", "Rewrite one real email. Ask for a shorter version, then a warmer one, and compare."],
        [1, "tools", "NotebookLM", "Upload one long document you have to read and ask it five questions. Check two answers against the source."],
        [1, "youtube", "The AI Advantage", "Watch one workflow video and copy the prompt into your own work."],
        [2, "training", "Prompt Engineering Guide", "Read the basics section, then rewrite your most used prompt with a role, an example and an output format."],
        [2, "tools", "Perplexity", "Research a decision you need to make. Open every source it cites before you trust the answer."],
        [2, "tools", "Granola", "Use it in one meeting, with everyone's consent, and send the action items the same day."],
        [2, "podcasts", "How I AI", "Listen to one episode and try the workflow it shows."],
        [3, "tools", "Zapier AI", "Automate one task you repeat every week, from trigger to finished result."],
        [3, "tools", "Claude Cowork", "Hand over one multi-step task with files. Note where you had to step in."],
        [3, "knowledge", "AI Snake Oil", "Read one post and write three rules for when you will not use AI."],
      ],
    },
    creative: {
      label: "Make images, video and audio",
      blurb: "From a first prompt to a finished piece.",
      tags: ["Image", "Video", "Creative", "Generation", "Design", "Audio", "Music", "Voice", "Midjourney", "AI Art"],
      steps: [
        [1, "tools", "Canva Magic Studio", "Make one social post from a text prompt, then fix the text by hand."],
        [1, "tools", "Ideogram", "Make a poster with a readable headline. Try three styles of the same idea."],
        [1, "youtube", "Olivio Sarikas", "Watch one beginner video and recreate the result."],
        [1, "tools", "Suno", "Make a 30-second track for the poster you made."],
        [2, "tools", "Midjourney", "Create five images that look like one set: same subject, light and palette."],
        [2, "tools", "Adobe Firefly", "Extend or repair a photo you took yourself."],
        [2, "tools", "ElevenLabs", "Record a 60-second narration from your own script. Only clone a voice you have permission to use."],
        [2, "tools", "Runway", "Turn one of your images into a five-second shot."],
        [3, "knowledge", "Post-Sora Video AI Landscape 2026", "Compare two video tools for your next project on price, length and rights."],
        [3, "tools", "Descript", "Edit your shots, narration and track into one finished minute."],
        [3, "tools", "Stable Diffusion", "Run one image on your own machine and note what you can control that hosted tools hide."],
        [3, "training", "Hugging Face Diffusion Models Course", "Finish unit 1 so you know what the model is doing."],
      ],
    },
    coding: {
      label: "Code with AI",
      blurb: "Pick an assistant, prompt it well and ship with it.",
      tags: ["Coding", "IDE", "Developer", "CLI", "GitHub", "Full-Stack", "Prompt Engineering", "Agent", "Programming", "Web Dev", "Tutorials"],
      steps: [
        [1, "knowledge", "Vibe Coding Handbook", "Read it and pick one tiny app to build."],
        [1, "tools", "Lovable", "Build the tiny app from a description, then change one thing by asking."],
        [1, "youtube", "freeCodeCamp.org", "Work through the first hour of a beginner course in one language."],
        [1, "tools", "Replit", "Rebuild the app here and read every file it wrote. Ask about any line you can't explain."],
        [2, "tools", "GitHub Copilot", "Use it for a day, then delete one suggestion you accepted without understanding."],
        [2, "tools", "Cursor", "Make a change that touches three files and review the diff before you accept it."],
        [2, "knowledge", "Cursor Documentation", "Write a rules file for one project: style, test command and what not to touch."],
        [2, "training", "Anthropic Courses", "Finish the prompt engineering lessons with a prompt from your own code."],
        [3, "tools", "Claude Code", "Fix one real bug test-first: have it write the failing test before the fix."],
        [3, "knowledge", "AI Coding Tools Comparison 2026", "Run the same task in two tools and keep the one whose diff you would merge."],
        [3, "knowledge", "AI Agent Security Best Practices", "List what your assistant can read, run and send. Remove one permission."],
        [3, "knowledge", "Simon Willison's Blog", "Read two posts on testing AI-written code and add one check to your build."],
      ],
    },
    agents: {
      label: "Build AI agents and apps",
      blurb: "APIs, retrieval, tool use and multi-step agents.",
      tags: ["Agents", "LangChain", "RAG", "Agent", "Protocol", "Framework", "SDK", "API", "Vector DB", "Evaluation"],
      steps: [
        [1, "training", "Microsoft Generative AI for Beginners", "Finish the first three lessons."],
        [1, "tools", "Google AI Studio", "Get one prompt working in the playground, then export it as code."],
        [1, "knowledge", "Anthropic Prompt Engineering Guide", "Make your prompt return valid JSON ten times in a row."],
        [1, "bleedingEdge", "n8n", "Build a no-code flow that reads something, asks a model and saves the answer."],
        [2, "training", "DeepLearning.AI Short Courses", "Take one short course on retrieval or tool use."],
        [2, "bleedingEdge", "Anthropic Tool Use", "Give a model one tool that reads data. Log every call it makes."],
        [2, "knowledge", "Pinecone Learning Center", "Build search over 20 of your own documents and write ten questions with known answers."],
        [2, "bleedingEdge", "MCP Servers", "Connect one existing server, then write your own with a single tool."],
        [3, "tools", "Anthropic Claude Agent SDK", "Build an agent that finishes one task you do by hand, with a step limit."],
        [3, "bleedingEdge", "LangGraph", "Add a point where a person must approve before the agent acts."],
        [3, "bleedingEdge", "Braintrust", "Turn your ten questions into an automatic test and make one change that raises the score."],
        [3, "knowledge", "AI Agent Security Best Practices", "Try to trick your agent with a malicious document, then block it."],
      ],
    },
    ml: {
      label: "Learn machine learning",
      blurb: "The ideas, the models and the practice.",
      tags: ["Machine Learning", "Deep Learning", "Neural Networks", "Python", "PyTorch", "Data Science", "Kaggle", "ML"],
      steps: [
        [1, "knowledge", "Teachable Machine by Google", "Train an image classifier with your webcam, then find a case that fools it."],
        [1, "training", "3Blue1Brown Neural Networks Series", "Watch the first two videos and draw a network from memory."],
        [1, "youtube", "StatQuest with Josh Starmer", "Watch the videos on training and testing data, then on overfitting."],
        [1, "training", "Kaggle Intro to Machine Learning", "Finish the course and submit your first prediction."],
        [2, "training", "Machine Learning Specialization", "Finish course 1 and explain gradient descent in three sentences."],
        [2, "knowledge", "scikit-learn Documentation", "Train two models on one dataset and pick a winner with cross-validation."],
        [2, "training", "Kaggle Intro to Deep Learning", "Finish the course and compare the result with your scikit-learn model."],
        [2, "training", "fast.ai Practical Deep Learning for Coders", "Finish lesson 1 and train an image model on your own photos."],
        [3, "training", "Neural Network: Zero to Hero (Karpathy)", "Write backpropagation from scratch along with the first video."],
        [3, "knowledge", "Attention Is All You Need (Paper)", "Read it next to Jay Alammar's illustrated version and label each part of the diagram."],
        [3, "training", "Hugging Face NLP Course", "Fine-tune a small model and publish it with a model card."],
        [3, "training", "Made With ML – MLOps Course", "Put one model behind an API with tests and monitoring."],
      ],
    },
    strategy: {
      label: "Lead AI in a team",
      blurb: "What to adopt, what it costs and what can go wrong.",
      tags: ["Business", "Strategy", "Enterprise", "Policy", "AI Ethics", "Industry", "Governance", "AI Safety"],
      steps: [
        [1, "training", "AI For Everyone", "Finish week 1 and list five team tasks, marked likely, unsure or no."],
        [1, "podcasts", "The AI in Business Podcast", "Listen to one case study close to your field and note what it cost."],
        [1, "tools", "Gemini Deep Research", "Ask for a report on AI in your industry, then check five of its claims."],
        [1, "dailyWatch", "The Rundown AI", "Read it for a week and save only what affects your team."],
        [2, "training", "Ethics of AI (University of Helsinki)", "Finish chapter 1 and name who could be harmed by your top idea."],
        [2, "tools", "Gamma", "Write a five-slide pilot plan: task, owner, budget, measure and end date."],
        [2, "bleedingEdge", "Anthropic Claude for Work", "Compare two vendors on data retention, training use and admin controls."],
        [2, "knowledge", "The Batch by Andrew Ng", "Read two issues and bring one item to your next team meeting."],
        [3, "knowledge", "NIST AI Risk Management Framework", "Score your pilot against its four functions."],
        [3, "knowledge", "EU AI Act", "Work out which risk category your pilot falls into, and who should confirm it."],
        [3, "knowledge", "State of AI Agents Report Q1 2026", "Compare your plan with what other teams report."],
      ],
    },
  };

  function catalog() {
    return CATEGORIES.flatMap((category) =>
      ((window.siteData || {})[category] || []).map((item) => ({ ...item, category }))
    );
  }

  /**
   * @param {{goal: string, level: number, pace: number}} choice pace is steps per week
   * @param {string[]} inUse tools to leave out because you already use them
   */
  function build({ goal, level, pace }, inUse = []) {
    const steps = GOALS[goal].steps
      .filter(([stepLevel, category, title]) => stepLevel >= level && !(category === "tools" && inUse.includes(title)))
      .map(([, category, title, task]) => ({ category, title, task }));
    return { goal, level, pace, steps, done: [], skipped: [] };
  }

  /** Items like the given one: same category, shared goal tags, nearest level first. */
  function alternatives(path, step) {
    const { tags } = GOALS[path.goal];
    const items = catalog();
    const current = items.find((item) => item.category === step.category && item.title === step.title);
    const taken = new Set([...path.skipped, ...path.steps.map(({ title }) => title)]);
    const score = (item) =>
      (item.tags || []).filter((tag) => tags.includes(tag)).length * 2 - Math.abs(item.level - (current ? current.level : 3));
    return items
      .filter((item) => item.category === step.category && !taken.has(item.title))
      .filter((item) => (item.tags || []).some((tag) => tags.includes(tag)))
      .sort((a, b) => score(b) - score(a) || a.title.localeCompare(b.title));
  }

  /** Replaces one step with the closest alternative. Returns its title, or null if none is left. */
  function swap(path, title) {
    const index = path.steps.findIndex((step) => step.title === title);
    const [next] = index === -1 ? [] : alternatives(path, path.steps[index]);
    if (!next) return null;
    path.skipped.push(title);
    path.steps[index] = { category: next.category, title: next.title, task: SWAP_TASK };
    return next.title;
  }

  /** Steps with their catalog item and week, leaving out items since removed from the catalog. */
  function resolve(path) {
    const byKey = new Map(catalog().map((item) => [item.category + "|" + item.title, item]));
    return path.steps
      .map((step) => ({ ...step, item: byKey.get(step.category + "|" + step.title), done: path.done.includes(step.title) }))
      .filter((step) => step.item)
      .map((step, index) => ({ ...step, week: Math.floor(index / path.pace) + 1 }));
  }

  /** Progress of the saved path, for the home page. Null when there is none. */
  function summary() {
    const path = window.ProfileStore && window.ProfileStore.getPath();
    if (!path || !GOALS[path.goal]) return null;
    const steps = resolve(path);
    const next = steps.find((step) => !step.done);
    return {
      goal: GOALS[path.goal].label,
      done: steps.filter((step) => step.done).length,
      total: steps.length,
      next: next ? next.title : null,
    };
  }

  window.LearningPath = { GOALS, LEVELS, build, swap, resolve, summary };
})();
