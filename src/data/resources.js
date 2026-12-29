// The Library. Every link, video and edition was checked on December 28, 2026.
// `ref` is an ISBN for books, a YouTube id for videos and podcasts, and an
// address for articles. The first pick in each area is where to start.
const item = (dimension, id, type, title, author, source, ref, description, start) => ({ dimension, id, type, title, author, source, ref, description, start: start === 1 });

export const RESOURCES = [
  // mental_health
  item("mental_health", "mh-8", "video", "How to practice emotional first aid", "Guy Winch", "TED", "F2hc2FLOdhI", "We look after a cut finger better than a hurt feeling. A psychologist on how to change that.", 1),
  item("mental_health", "mh-1", "book", "Why Has Nobody Told Me This Before?", "Dr. Julie Smith", "", "9780063227934", "A clinical psychologist’s everyday tools for low mood, worry and self-doubt. Good for dipping into."),
  item("mental_health", "mh-9", "book", "Maybe You Should Talk to Someone", "Lori Gottlieb", "", "9781328662057", "A therapist sees a therapist. Funny, honest, and a kind way in if you’re curious about therapy."),
  item("mental_health", "mh-10", "book", "Self-Compassion", "Kristin Neff", "", "9780061733529", "The research behind being kinder to yourself, with exercises to try."),
  item("mental_health", "mh-2", "book", "The Body Keeps the Score", "Bessel van der Kolk", "", "9780670785933", "How trauma stays in the body and what can help. It describes difficult experiences, so go gently."),
  item("mental_health", "mh-4", "video", "How to make stress your friend", "Kelly McGonigal", "TED", "RcGyVTAoXEU", "What if a racing heart is your body getting ready to help you?"),
  item("mental_health", "mh-7", "podcast", "You can change who you are in 30 days", "Lisa Feldman Barrett", "The Diary of a CEO", "rCtvAvZtJyE", "A neuroscientist on how your brain builds emotions, and how much say you have in them."),
  item("mental_health", "mh-11", "article", "5 steps to mental wellbeing", "NHS", "", "https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/five-steps-to-mental-wellbeing/", "Five small, practical things to try, on one page."),
  item("mental_health", "mh-3", "article", "Understanding anxiety", "Anxiety & Depression Association of America", "", "https://adaa.org/understanding-anxiety", "What anxiety is, the forms it takes, and where to find help."),
  // physical_health
  item("physical_health", "ph-8", "video", "The brain-changing benefits of exercise", "Wendy Suzuki", "TED", "BHY0FxzoKZE", "A neuroscientist on what moving does for mood, focus and memory.", 1),
  item("physical_health", "ph-2", "book", "Why We Sleep", "Matthew Walker", "", "9781501144318", "A readable case for protecting your sleep."),
  item("physical_health", "ph-9", "book", "Rest Is Resistance", "Tricia Hersey", "", "9780316365215", "The founder of The Nap Ministry on rest as something you don’t have to earn."),
  item("physical_health", "ph-1", "book", "Outlive", "Peter Attia", "", "9780593236598", "A doctor’s long view on staying well. Detailed, for when you want the whole picture."),
  item("physical_health", "ph-3", "article", "Physical activity guidelines for adults", "NHS", "", "https://www.nhs.uk/live-well/exercise/exercise-guidelines/physical-activity-guidelines-for-adults-aged-19-to-64/", "How much movement helps, in plain terms, with everyday examples."),
  // career_finances
  item("career_finances", "cf-6", "article", "How to pick a career (that actually fits you)", "Tim Urban", "Wait But Why", "https://waitbutwhy.com/2018/04/picking-career.html", "A long, funny read that treats a career as a series of experiments.", 1),
  item("career_finances", "cf-7", "book", "Get Good with Money", "Tiffany Aliche", "", "9780593232743", "Ten friendly steps from a teacher who rebuilt her own finances."),
  item("career_finances", "cf-1", "book", "The Psychology of Money", "Morgan Housel", "", "9780857197689", "Short stories about why we do what we do with money."),
  item("career_finances", "cf-8", "book", "I Will Teach You to Be Rich", "Ramit Sethi", "", "9781523505746", "A direct plan for saving and spending on what you love. The accounts it names are American."),
  item("career_finances", "cf-2", "book", "So Good They Can't Ignore You", "Cal Newport", "", "9781455509126", "Why getting good at something can come before finding your passion."),
  item("career_finances", "cf-4", "video", "How to manage your money (50/30/20 rule)", "Marko", "WhiteBoard Finance", "HQzoZfc3GwQ", "A simple way to split what you earn, drawn on a whiteboard."),
  item("career_finances", "cf-9", "article", "A beginner's guide to managing your money", "MoneyHelper", "", "https://www.moneyhelper.org.uk/en/everyday-money/budgeting/beginners-guide-to-managing-your-money", "Free, impartial basics on budgets, debt and saving. Written for the UK."),
  item("career_finances", "cf-3", "article", "The Stock Series", "JL Collins", "", "https://jlcollinsnh.com/stock-series/", "A patient introduction to investing, one post at a time."),
  // life_vision
  item("life_vision", "lv-7", "video", "The psychology of your future self", "Dan Gilbert", "TED", "XNbaR54Gpj4", "We think we’re finished. We’re not. The talk closest to what Ever in Draft is about.", 1),
  item("life_vision", "lv-1", "book", "Designing Your Life", "Bill Burnett & Dave Evans", "", "9781101875322", "Try out versions of your life the way a designer would, before you commit."),
  item("life_vision", "lv-2", "book", "Four Thousand Weeks", "Oliver Burkeman", "", "9780374159122", "Life is short and you can’t do it all, which turns out to be a relief."),
  item("life_vision", "lv-8", "video", "Why some of us don’t have one true calling", "Emilie Wapnick", "TED", "4sZdcB6bjI8", "For anyone with too many interests to choose just one."),
  item("life_vision", "lv-9", "video", "How to make hard choices", "Ruth Chang", "TED", "8GQZuzIdeQQ", "A philosopher on what to do when neither option is better."),
  item("life_vision", "lv-4", "video", "How to find work you love", "Scott Dinsmore", "TEDx", "5o1nCKGk5Bs", "Start with what matters to you, then find people who are doing it."),
  item("life_vision", "lv-3", "article", "The Wheel of Life", "MindTools", "", "https://www.mindtools.com/pages/article/newHTE_93.htm", "Where the wheel idea comes from and how to read yours."),
  // personal_development
  item("personal_development", "pd-7", "video", "The power of believing that you can improve", "Carol Dweck", "TED", "_X0mgOOSpLU", "The two small words “not yet”, and what they change.", 1),
  item("personal_development", "pd-1", "book", "Atomic Habits", "James Clear", "", "9780735211292", "The practical one. Small changes, made easy to repeat."),
  item("personal_development", "pd-8", "book", "Set Boundaries, Find Peace", "Nedra Glover Tawwab", "", "9780593192092", "Clear words for saying no, from a therapist."),
  item("personal_development", "pd-9", "book", "Year of Yes", "Shonda Rhimes", "", "9781476777092", "What happened when a very busy, very shy person said yes for a year."),
  item("personal_development", "pd-2", "book", "Mindset", "Carol Dweck", "", "9780345472328", "The book behind the talk, on how we learn and fail."),
  item("personal_development", "pd-10", "video", "Inside the mind of a master procrastinator", "Tim Urban", "TED", "arj7oStGLkU", "Meet the Instant Gratification Monkey. You may recognise him."),
  item("personal_development", "pd-11", "video", "Get comfortable with being uncomfortable", "Luvvie Ajayi Jones", "TED", "QijH4UAqGD8", "On speaking up when your voice shakes."),
  item("personal_development", "pd-4", "video", "The skill of self confidence", "Dr. Ivan Joseph", "TEDx", "w-HYZv6HzAs", "A football coach on why confidence can be practised."),
  item("personal_development", "pd-3", "article", "How to build new habits", "James Clear", "", "https://jamesclear.com/habit-guide", "The main ideas of Atomic Habits, free."),
  // spirituality
  item("spirituality", "sp-4", "video", "All it takes is 10 mindful minutes", "Andy Puddicombe", "TED", "qzR62JJCMBQ", "A former monk makes the case for doing nothing for ten minutes.", 1),
  item("spirituality", "sp-7", "book", "When Things Fall Apart", "Pema Chödrön", "", "9781611803433", "Buddhist advice for hard times. Short chapters, one at a time."),
  item("spirituality", "sp-2", "book", "Man's Search for Meaning", "Viktor Frankl", "", "9780807014271", "A psychiatrist on finding meaning, written after surviving the Nazi camps. Brief and heavy."),
  item("spirituality", "sp-1", "book", "The Untethered Soul", "Michael A. Singer", "", "9781572245372", "On noticing your thoughts without having to follow each one."),
  item("spirituality", "sp-8", "video", "There's more to life than being happy", "Emily Esfahani Smith", "TED", "y9Trdafp83U", "Four places people find meaning."),
  item("spirituality", "sp-9", "video", "The art of stillness", "Pico Iyer", "TED", "aUBawr1hUwo", "A travel writer on the pleasure of going nowhere."),
  item("spirituality", "sp-10", "article", "Gratitude journal", "Greater Good in Action", "UC Berkeley", "https://ggia.berkeley.edu/practice/gratitude_journal", "A simple writing practice, with the research behind it."),
  item("spirituality", "sp-3", "article", "Meditation for beginners", "Headspace", "", "https://www.headspace.com/meditation/meditation-for-beginners", "What to expect the first few times you try it."),
  // creativity
  item("creativity", "cr-6", "video", "Your elusive creative genius", "Elizabeth Gilbert", "TED", "86x-u-tz0MA", "A lighter way to think about where ideas come from. Good on a stuck day.", 1),
  item("creativity", "cr-1", "book", "Big Magic", "Elizabeth Gilbert", "", "9781594634710", "Permission to make things without needing them to be brilliant."),
  item("creativity", "cr-7", "book", "The Creative Act", "Rick Rubin", "", "9780593652886", "Short thoughts on making things. Open it anywhere."),
  item("creativity", "cr-2", "book", "The Artist's Way", "Julia Cameron", "", "9781585421466", "A twelve-week course for getting your creativity back, starting with morning pages."),
  item("creativity", "cr-8", "video", "The danger of a single story", "Chimamanda Ngozi Adichie", "TED", "D9Ihs241zeg", "Why it matters who tells the story, and how many stories we hear."),
  item("creativity", "cr-4", "video", "Where does creativity hide?", "Amy Tan", "TED", "8D0pwe4vaQo", "A novelist goes looking for where her ideas begin."),
  item("creativity", "cr-9", "article", "Creativity", "James Clear", "", "https://jamesclear.com/creativity", "A free guide to how ideas form, with a few habits to borrow."),
  // relationships
  item("relationships", "rl-7", "video", "What makes a good life?", "Robert Waldinger", "TED", "8KkKuTCFvzI", "Lessons from the longest study on happiness. The short answer is each other.", 1),
  item("relationships", "rl-8", "book", "All About Love", "bell hooks", "", "9780060959470", "Love as something we do, and can learn to do better."),
  item("relationships", "rl-2", "book", "Attached", "Amir Levine & Rachel Heller", "", "9781585429134", "Why some of us cling and some of us run."),
  item("relationships", "rl-1", "book", "Hold Me Tight", "Dr. Sue Johnson", "", "9780316113007", "Seven conversations for couples who want to feel closer."),
  item("relationships", "rl-9", "video", "The power of vulnerability", "Brené Brown", "TED", "iCvmsMzlF7o", "On letting ourselves be seen, from someone who studied it reluctantly."),
  item("relationships", "rl-10", "video", "10 ways to have a better conversation", "Celeste Headlee", "TED", "R1vskiVDwl4", "A radio host’s rules. The main one is to listen."),
  item("relationships", "rl-3", "article", "The four horsemen", "The Gottman Institute", "", "https://www.gottman.com/blog/the-four-horsemen-recognizing-criticism-contempt-defensiveness-and-stonewalling/", "Four habits that wear a relationship down, and what to do in their place."),
];
