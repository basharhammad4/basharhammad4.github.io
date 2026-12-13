# basharhammad4.github.io

Portfolio of Bashar Hammad, GRC Consultant. A single static page built with Astro, Tailwind CSS, GSAP and Lenis.

## Change the content

All text lives in [`src/content/profile.json`](src/content/profile.json). You can edit it on GitHub (open the file, press the pencil, commit to `main`) or on your computer.

A push to `main` rebuilds and publishes the site, usually within two minutes. Progress is in the **Actions** tab.

### TODO fields

A value that starts with `TODO` is a placeholder. It shows in orange while you run the site locally and is left out of the published site. To list them all:

```
npm run todo
```

Replace the whole value, including the word `TODO`.

### Common edits

| To change | Edit |
| --- | --- |
| Hero numbers | `hero.metrics`, and the matching terminal line in `hero.terminal.lines` |
| A case study | `caseStudies.items`. `frameworks` drives the filter and takes `nist`, `iso`, `cis` or `cbj`. `tags` are the labels on the card. |
| A case study's status chip | `from` is shown first, then it flips to `status`: `Delivered`, `Implemented` or `In progress` |
| A certification | `credentials.certifications`. Set `status` to `in-progress` or `complete`. The list appears once a name is filled in. |
| Control references | `frameworks.themes[].refs` |
| CV | Replace `public/Bashar-Hammad-CV.pdf`, keeping the file name |

## Run it locally

Needs Node 22.23 or later.

```
npm install
npm run dev
```

## Social images

`public/og.png` (1200x630, used when the link is shared) and `social/linkedin-featured.png` (1200x627, upload to LinkedIn Featured) are rendered from the hero. After changing the hero:

```
npm run build
npm run images
```

Commit the two files. This needs Chrome or Edge installed.

## First-time setup on GitHub

In **Settings > Pages**, set **Source** to **GitHub Actions**. Do this once, before the first push to `main`.

## Previous site

The earlier single-file portfolio is in this repository's history at commit `20e55de`.
