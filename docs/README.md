# benmola.github.io

A static one-page site, served by GitHub Pages from the repository root.

```
index.html               The page
src/css/styles.css       Styles, light and dark
src/js/am2.js            AM2 digestion model and feed controller
src/js/digester.js       Draws and runs the hero digester
src/js/site.js           Menu, section highlighting, publication filter
data/publications.json   Publications (new ones added automatically)
data/news.json           BiofuelAi news (automatic, do not edit)
data/linkedin.json       LinkedIn posts (added by hand, see below)
data/repos.json          GitHub repositories (language and stars automatic)
data/cv_data.json        CV data; its "activities" list feeds Talks and training
cv/cv.html               Source of cv/CV.pdf: edit, then print to PDF from Chrome
posts/                   Interactive explainers; each has a script in src/js/
data/post-adm1.json      Results for the ADM1 post, made by scripts/make_adm1_post.py
data/post-mtgp.json      Output of the ESCAPE 35 multi-task GP code, for the GP post
data/post-koopman.json   EDMD models for the Koopman post
data/post-openad.json    OpenAD-lib results for the library tour
data/post-llm.json       Language-model test results for the LLM post
src/js/numeric.js        Linear algebra and descent methods used by the theory posts
src/js/kkt.js, ocp.js    The constrained problem and the optimal control problem behind them
media/                   Videos, their .webp posters, and the .jpg social cards
404.html                 Shown for any address that does not exist
sitemap.xml              Add new posts here
pages/                   Redirects from the old page addresses
scripts/update_data.py   Fetches publications, news and repository details
scripts/build_site.py    Renders everything in data/ into index.html
```

## What updates itself

Every morning `.github/workflows/update_site.yml` runs both scripts and publishes
any change. It also runs whenever a file in `data/` is pushed, so data can be
edited directly on github.com. To run it by hand: Actions, Update site data, Run
workflow.

## Adding a LinkedIn post

LinkedIn does not let websites read posts automatically. Copy the link to the post
and add it to `data/linkedin.json`:

```json
[
    {"date": "2026-12-18", "title": "What the post is about", "url": "https://www.linkedin.com/posts/..."}
]
```

## Adding other things

- A talk: `activities` in `data/cv_data.json`.
- A repository: give it the topic `portfolio` on GitHub, or add it to `data/repos.json`.
- A publication OpenAlex has missed: `data/publications.json`
  (type: journal, conference, preprint or thesis).

Preview with `python -m http.server` and open http://localhost:8000.

## Tailored CV Generator

The `cv_generator.py` script creates customized CVs based on job descriptions.

### Usage

```bash
# Using a job description file
python scripts/cv_generator.py --job-description job_posting.txt

# Interactive mode
python scripts/cv_generator.py --interactive

# With options
python scripts/cv_generator.py -j job.txt -o CV_for_company.tex --max-projects 3
```

### Features

- **Keyword extraction**: Identifies relevant skills, technologies, and domains from job descriptions
- **Relevance scoring**: Scores experiences and projects based on keyword matches
- **Automatic prioritization**: Reorders CV sections to highlight most relevant content
- **Skill highlighting**: Bolds matching skills in the output

## Development

### Local Preview

Open `index.html` directly in a browser or use a local server:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`

### Updating Publications

1. Edit `data/publications.json` to add new publications
2. Run the appropriate update script to regenerate HTML

### Generating CV

```bash
cd scripts
python generate_cv.py  # Basic CV
python cv_generator.py -i  # Tailored CV with job matching
```

## Technologies

- **Frontend**: HTML5, CSS3, Bootstrap 5
- **Icons**: Font Awesome, Academicons
- **Python**: CV generation scripts
- **LaTeX**: CV document compilation
