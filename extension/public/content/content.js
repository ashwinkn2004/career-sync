/**
 * CareerSync Content Script
 * Scrapes job details from 5 supported job boards.
 * Uses textContent (more reliable than innerText for SPAs).
 * Multiple fallback selectors per field to survive DOM updates.
 */

(function () {
  const hostname = window.location.hostname.replace("www.", "");

  function getPlatform() {
    if (hostname.includes("linkedin.com")) return "LinkedIn";
    if (hostname.includes("indeed.com")) return "Indeed";
    if (hostname.includes("naukri.com")) return "Naukri";
    if (hostname.includes("internshala.com")) return "Internshala";
    if (hostname.includes("wellfound.com")) return "Wellfound";
    return "Unknown";
  }

  /** Helper to find same-origin iframe on Indeed */
  function getIndeedIframeDoc() {
    const iframe = document.querySelector('iframe[id="vjs-container-iframe"]') || 
                   document.querySelector('iframe[name="vjs-container-iframe"]') ||
                   document.querySelector('iframe[class*="vjs-container"]');
    if (iframe) {
      try {
        return iframe.contentDocument || iframe.contentWindow.document;
      } catch (_) {
        // Cross-origin blocker or null
      }
    }
    return null;
  }

  /** Try each selector in order, return the first non-empty textContent */
  function getText(doc, selectors) {
    const activeDoc = doc || document;
    for (const sel of selectors) {
      try {
        const el = activeDoc.querySelector(sel);
        if (el) {
          const text = (el.textContent || el.innerText || "").trim();
          if (text) return text;
        }
      } catch (_) { /* invalid selector — skip */ }
    }
    return "";
  }

  /** Get all matching elements and join their text (useful for description blocks) */
  function getMultiText(doc, selectors) {
    const activeDoc = doc || document;
    for (const sel of selectors) {
      try {
        const el = activeDoc.querySelector(sel);
        if (el) {
          const text = (el.textContent || el.innerText || "").trim();
          if (text && text.length > 50) return text; // description should be substantial
        }
      } catch (_) { /* skip */ }
    }
    return "";
  }

  function cleanText(text) {
    return (text || "")
      .replace(/\u00a0/g, " ")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  function getTextFromFirstElement(doc, selectors) {
    const activeDoc = doc || document;
    for (const sel of selectors) {
      try {
        const elements = Array.from(activeDoc.querySelectorAll(sel));
        for (const el of elements) {
          const text = cleanText(el.getAttribute?.("content") || el.textContent || el.innerText || "");
          if (text) return text;
        }
      } catch (_) { /* invalid selector - skip */ }
    }
    return "";
  }

  function getLinkedInCurrentJobContainer() {
    const selectors = [
      ".jobs-search__job-details--container",
      ".jobs-search__job-details",
      ".jobs-details",
      ".job-view-layout",
      ".scaffold-layout__detail",
      "main",
    ];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el && cleanText(el.textContent).length > 80) return el;
    }
    return document;
  }

  function getElementText(el) {
    return cleanText(el?.textContent || el?.innerText || "");
  }

  function clickLinkedInSeeMore(root) {
    const activeRoot = root || document;
    const buttons = Array.from(activeRoot.querySelectorAll("button, [role='button']"));
    for (const button of buttons) {
      const label = cleanText(
        button.getAttribute("aria-label") ||
        button.textContent ||
        button.innerText ||
        ""
      ).toLowerCase();
      if (
        label.includes("show more") ||
        label.includes("see more") ||
        label.includes("more description")
      ) {
        try { button.click(); } catch (_) {}
      }
    }
  }

  function getLinkedInDescription(root) {
    const activeRoot = root || document;
    const selectors = [
      "#job-details",
      ".jobs-description",
      ".jobs-description__content",
      ".jobs-description-content__text",
      ".jobs-box__html-content",
      ".job-description__content",
      ".description__text",
      ".jobs-description-content",
      ".jobs-description__container",
      ".jobs-details__main-content",
      '[class*="jobs-description-content"]',
      '[class*="jobs-description"]',
      '[class*="job-description"]',
      "article",
    ];

    for (const sel of selectors) {
      try {
        const matches = [];
        if (activeRoot.matches?.(sel)) matches.push(activeRoot);
        matches.push(...Array.from(activeRoot.querySelectorAll(sel)));

        for (const el of matches) {
          const text = getElementText(el);
          if (text.length > 80) return text;
        }
      } catch (_) {}
    }

    const fullText = getElementText(activeRoot);
    if (fullText.length < 120) return "";

    const markers = [
      /about\s+the\s+job/i,
      /job\s+description/i,
      /responsibilities/i,
      /requirements/i,
      /qualifications/i,
    ];
    for (const marker of markers) {
      const match = fullText.search(marker);
      if (match >= 0) return fullText.slice(match, Math.min(fullText.length, match + 5000)).trim();
    }

    return fullText.length > 250 ? fullText.slice(0, 5000).trim() : "";
  }

  function getLinkedInActionData(root) {
    const activeRoot = root || document;
    const currentUrl = window.location.href;
    let applyUrl = "";
    let applyText = "";
    let postUrl = "";
    let posterProfileUrl = "";
    let easyApply = false;

    const links = Array.from(activeRoot.querySelectorAll("a[href]"));
    for (const link of links) {
      const href = link.href;
      const text = cleanText(link.textContent || link.getAttribute("aria-label") || "");

      if (!postUrl && /linkedin\.com\/feed\/update|linkedin\.com\/posts\//i.test(href)) {
        postUrl = href;
      }

      if (!posterProfileUrl && /linkedin\.com\/in\//i.test(href)) {
        posterProfileUrl = href;
      }

      if (
        !applyUrl &&
        href &&
        href !== currentUrl &&
        !href.includes("linkedin.com/company/") &&
        !href.includes("linkedin.com/in/") &&
        !href.includes("linkedin.com/feed/") &&
        !href.includes("linkedin.com/jobs/search") &&
        /(apply|career|job|greenhouse|lever|workday|ashby|recruitee|wellfound|angel|forms\.gle|docs\.google|mailto:)/i.test(href + " " + text)
      ) {
        applyUrl = href;
        applyText = text || "Apply";
      }
    }

    const buttons = Array.from(activeRoot.querySelectorAll("button, [role='button']"));
    for (const button of buttons) {
      const label = cleanText(button.getAttribute("aria-label") || button.textContent || "");
      if (!applyText && /easy apply|apply/i.test(label)) {
        applyText = label;
      }
      if (/easy apply|apply/i.test(label)) {
        easyApply = true;
      }
    }

    return {
      pageUrl: currentUrl,
      applyUrl,
      applyText,
      easyApply,
      postUrl,
      posterProfileUrl,
    };
  }

  function clickLinkedInApply() {
    const root = getLinkedInCurrentJobContainer();
    const buttons = Array.from(root.querySelectorAll("button, [role='button']"));
    const applyButton = buttons.find((button) => {
      const label = cleanText(button.getAttribute("aria-label") || button.textContent || "");
      return /easy apply|apply/i.test(label) && !button.disabled;
    });

    if (!applyButton) {
      return { success: false, error: "No LinkedIn Apply button found on this page." };
    }

    applyButton.click();
    return { success: true };
  }

  /** Strip rating numbers and review counts appended to company names
   *  e.g. "DigitalFlake Solutions4.09 Reviews" → "DigitalFlake Solutions" */
  function cleanCompanyName(raw) {
    if (!raw) return raw;
    // Remove patterns like "4.09 Reviews", "4.0 Reviews", "3 Reviews", "100+ Reviews" etc.
    return raw
      .replace(/\s*\d+(\.\d+)?\+?\s*reviews?/gi, "")
      // Also strip trailing isolated numbers like "4.09" or "4.0" at the end
      .replace(/\s*\d+\.\d+\s*$/, "")
      .trim();
  }

  /** JSON-LD metadata extractor as a general fallback */
  function getJsonLdJobData() {
    const scripts = document.querySelectorAll('script[type="application/ld+json"]');
    for (const script of scripts) {
      try {
        const data = JSON.parse(script.textContent);
        const objects = Array.isArray(data) ? data : [data];
        for (const obj of objects) {
          if (obj["@type"] === "JobPosting" || (typeof obj["@type"] === "string" && obj["@type"].includes("JobPosting"))) {
            const title = (obj.title || "").trim();
            let company = "";
            if (obj.hiringOrganization) {
              company = (typeof obj.hiringOrganization === "string" ? obj.hiringOrganization : obj.hiringOrganization.name || "").trim();
            }
            let location = "";
            if (obj.jobLocation?.address) {
              const addr = obj.jobLocation.address;
              location = [addr.addressLocality, addr.addressRegion, addr.addressCountry]
                .filter(Boolean)
                .join(", ");
            } else if (typeof obj.jobLocation === "string") {
              location = obj.jobLocation;
            }
            let description = (obj.description || "").trim();
            if (description) {
              const tempDiv = document.createElement("div");
              tempDiv.innerHTML = description;
              description = (tempDiv.textContent || tempDiv.innerText || description).trim();
            }
            return { title, company, location, description };
          }
        }
      } catch (_) {
        // ignore JSON parse errors
      }
    }
    return null;
  }

  /** Extract unique contact emails from text, filtering out platform domains */
  function extractEmails(text) {
    if (!text) return [];
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,10}/g;
    const matches = text.match(emailRegex) || [];
    const ignoredDomains = [
      'linkedin.com', 'indeed.com', 'naukri.com', 'internshala.com', 
      'wellfound.com', 'angel.co', 'sentry.io', 'github.com', 'google.com', 
      'w3.org', 'example.com', 'domain.com'
    ];
    return [...new Set(matches)].filter(email => {
      const domain = email.split('@')[1]?.toLowerCase();
      return domain && !ignoredDomains.some(ignored => domain.includes(ignored));
    });
  }

  // ── LinkedIn ─────────────────────────────────────────────────────────────────

  /** Detect if we are on a LinkedIn feed/post search page rather than a job listing */
  function isLinkedInPostPage() {
    const path = window.location.pathname;
    return (
      path.includes("/search/results/content") ||
      path.includes("/feed") ||
      path.startsWith("/posts/") ||
      (path.includes("/search/results/") && window.location.search.includes("keywords"))
    );
  }

  /** Score a block of text for how likely it is to be a job posting.
   *  Returns a numeric score — higher = more job-like. */
  function scoreJobPost(text) {
    const t = text.toLowerCase();
    let score = 0;

    // Strong job indicators — each worth 2 points
    const strongSignals = [
      "we're hiring", "we are hiring", "hiring now", "job opening", "job opportunity",
      "internship opportunity", "open position", "apply now", "send your resume",
      "send your cv", "dm me", "dm us", "share your resume", "interested candidates",
      "responsibilities:", "requirements:", "qualifications:", "what you'll do",
      "role:", "position:", "stipend:", "ctc:", "salary:", "compensation:",
    ];
    strongSignals.forEach(kw => { if (t.includes(kw)) score += 2; });

    // General job keywords — each worth 1 point
    const generalSignals = [
      "hiring", "looking for", "seeking", "internship", "intern", "full-time",
      "part-time", "remote", "hybrid", "onsite", "apply", "engineer", "developer",
      "designer", "analyst", "manager", "fresher", "graduate", "experience",
      "skills", "flutter", "react", "node", "python", "java", "android", "ios",
      "backend", "frontend", "fullstack", "devops", "data", "ml", "ai",
      "duration:", "type:", "location:", "contact:", "email:",
    ];
    generalSignals.forEach(kw => { if (t.includes(kw)) score += 1; });

    // Structural bonus: posts with labelled fields like "Role: X\nType: Y\n" are very likely job posts
    const labelCount = (t.match(/\b(role|type|duration|stipend|location|mode|skills?|contact|apply)\s*:/gi) || []).length;
    score += labelCount * 2;

    // Email present in post → strong signal
    if (/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(text)) score += 3;

    // Penalise if it looks like a general post (news, opinion, etc.)
    const nonJobSignals = ["congratulations", "happy to share", "excited to announce my new", "thank you for", "great article"];
    nonJobSignals.forEach(kw => { if (t.includes(kw)) score -= 2; });

    return score;
  }

  /** Scrape job data from a LinkedIn post/feed/search page.
   *  Scans ALL visible posts, scores each for job-relevance, and extracts
   *  details from the highest-scoring post. */
  function scrapeLinkedInPost() {
    // ── Step 1: Collect all post containers ──────────────────────────────────────
    // LinkedIn uses several different class names depending on context (feed, search, notifications)
    const containerSelectors = [
      // Search results page post containers (most common)
      ".search-results__list .occludable-update",
      ".search-results-container .occludable-update",
      // Feed page post cards
      ".occludable-update",
      ".feed-shared-update-v2",
      // Fallback: any element with a recognisable feed data-urn
      '[data-urn*="activity"]',
    ];

    let allPostEls = [];
    for (const sel of containerSelectors) {
      try {
        const found = Array.from(document.querySelectorAll(sel));
        if (found.length > 0) { allPostEls = found; break; }
      } catch (_) {}
    }

    // ── Step 2: Extract text from each post, score for job-relevance ──────────────
    let bestText = "";
    let bestScore = -Infinity;
    let bestEl = null;

    allPostEls.forEach(el => {
      const text = (el.textContent || "").trim();
      if (text.length < 60) return; // skip stubs
      const score = scoreJobPost(text);
      if (score > bestScore) {
        bestScore = score;
        bestText = text;
        bestEl = el;
      }
    });

    // Require a minimum score to avoid returning garbage from non-job pages
    if (bestScore < 3 || !bestText) {
      return { platform: "LinkedIn", title: "", company: "", location: "", description: "" };
    }

    const lines = bestText.split(/\n|\r/).map(l => l.trim()).filter(Boolean);

    // ── Step 3: Parse title ───────────────────────────────────────────────────────
    let title = "";
    // First pass: explicit label patterns
    for (const line of lines) {
      const m = line.match(/^(?:role|position|job title|opening|hiring for|we(?:'re| are) hiring)[:\s]+(.+)/i);
      if (m && m[1]) { title = m[1].trim(); break; }
    }
    // Second pass: line that IS the job title (short, contains a role keyword)
    if (!title) {
      for (const line of lines.slice(0, 15)) {
        if (/\b(intern|engineer|developer|analyst|designer|manager|lead|associate|architect|consultant)\b/i.test(line) && line.length < 90) {
          // Skip lines that are sentences (have multiple words before the role keyword)
          if (line.split(" ").length <= 8) { title = line; break; }
        }
      }
    }

    // ── Step 4: Parse company ─────────────────────────────────────────────────────
    let company = "";
    for (const line of lines) {
      const m = line.match(/^(?:company|organization|employer)[:\s]+(.+)/i)
               || line.match(/^(.+?)\s+is\s+(?:looking|hiring|seeking)/i)
               || line.match(/^(?:about|join)\s+(.+?)(?:\s*[!\-|]|$)/i);
      if (m && m[1] && m[1].trim().length < 60) { company = m[1].trim(); break; }
    }
    // Fallback: grab company from post author's headline ("Founder at Acme Corp")
    if (!company && bestEl) {
      const actorEl = bestEl.querySelector(
        ".update-components-actor__name, .feed-shared-actor__name, " +
        ".update-components-actor__title span[aria-hidden='true'], " +
        ".feed-shared-actor__sub-description"
      );
      if (actorEl) {
        const actorText = (actorEl.textContent || "").trim();
        const atMatch = actorText.match(/\bat\s+(.+)/i);
        if (atMatch) company = atMatch[1].split(/[|\-•]/)[0].trim();
      }
    }

    // ── Step 5: Parse location ────────────────────────────────────────────────────
    let location = "";
    for (const line of lines) {
      if (/^(?:location|city|place|work mode|mode)[:\s]+/i.test(line)) {
        location = line.replace(/^[^:]+:\s*/i, "").trim(); break;
      }
      if (/\b(remote|hybrid|onsite|on-site|bengaluru|bangalore|mumbai|delhi|pune|hyderabad|chennai|noida|gurugram|work from home|wfh)\b/i.test(line) && line.length < 60) {
        location = line; break;
      }
    }

    const actionData = getLinkedInActionData(bestEl || document);
    const emails = extractEmails(bestText);
    const applyInstruction = actionData.applyUrl
      ? `Apply link: ${actionData.applyUrl}`
      : actionData.posterProfileUrl
        ? `No direct apply link found. Contact the poster: ${actionData.posterProfileUrl}`
        : "No direct apply link found. Use the post text/contact details to apply.";

    return {
      platform: "LinkedIn",
      sourceType: "post",
      title,
      company,
      location,
      description: `${bestText}\n\n${applyInstruction}`,
      scrapedEmails: emails,
      ...actionData,
    };
  }

  function scrapeLinkedIn() {
    // Route to post scraper if on a feed/search page
    if (isLinkedInPostPage()) return scrapeLinkedInPost();

    const root = getLinkedInCurrentJobContainer();
    clickLinkedInSeeMore(root);

    // LinkedIn changes class names often. Prefer the visible details pane, then fall
    // back to broad page selectors and metadata.
    const title = getTextFromFirstElement(root, [
      ".job-details-jobs-unified-top-card__job-title h1",
      ".job-details-jobs-unified-top-card__job-title h2",
      ".job-details-jobs-unified-top-card__job-title",
      ".jobs-unified-top-card__job-title h1",
      ".jobs-unified-top-card__job-title h2",
      ".jobs-unified-top-card__job-title",
      ".job-details-jobs-unified-top-card__title",
      ".jobs-details-top-card__job-title",
      ".jobs-details-top-card__title",
      ".jobs-unified-top-card h1",
      ".jobs-unified-top-card h2",
      ".jobs-details__main-content h1",
      ".jobs-details__main-content h2",
      "h1.text-display-medium",
      "h2.t-24",
      ".t-24.t-bold",
      ".jobs-search__job-details h2",
      ".topcard__title",
      "h1",
    ]) || getTextFromFirstElement(document, [
      "meta[property='og:title']",
      "title",
    ]);

    let company = getTextFromFirstElement(root, [
      ".job-details-jobs-unified-top-card__company-name a",
      ".job-details-jobs-unified-top-card__company-name",
      ".jobs-unified-top-card__company-name a",
      ".jobs-unified-top-card__company-name",
      ".jobs-details-top-card__company-url",
      ".jobs-details-top-card__company-info a",
      ".jobs-details-top-card__company-info",
      ".topcard__org-name-link",
      ".topcard__flavor a",
      'a[data-tracking-control-name*="topcard__org"]',
      ".job-details-jobs-unified-top-card__primary-description-without-and-kanban-redesign a",
      ".job-details-jobs-unified-top-card__primary-description a",
      ".jobs-search-job-details__company-name a",
      ".jobs-search-job-details__company-name",
    ]);

    if (company.includes("\n")) {
      company = company.split("\n").map(cleanText).filter(Boolean)[0] || "";
    }

    let location = getTextFromFirstElement(root, [
      ".job-details-jobs-unified-top-card__bullet",
      ".jobs-unified-top-card__bullet",
      ".jobs-details-top-card__bullet",
      ".topcard__flavor--bullet",
      ".job-details-jobs-unified-top-card__workplace-type",
      ".jobs-unified-top-card__workplace-type",
      ".jobs-details-top-card__workplace-type",
      ".topcard__flavor:not(.topcard__flavor--metadata)",
      ".job-details-jobs-unified-top-card__primary-description",
    ]);

    if (location.includes("\n")) {
      location = location.split("\n").map(cleanText).filter(Boolean)[0] || "";
    }

    const description = getLinkedInDescription(root) || getLinkedInDescription(document);
    const actionData = getLinkedInActionData(root);

    return {
      platform: "LinkedIn",
      sourceType: "job",
      title: cleanText(title).replace(/\s*\|\s*LinkedIn.*$/i, ""),
      company: cleanCompanyName(cleanText(company)),
      location: cleanText(location),
      description: cleanText(description),
      ...actionData,
    };
  }

  // ── Indeed ───────────────────────────────────────────────────────────────────
  function scrapeIndeed() {
    const iframeDoc = getIndeedIframeDoc();
    const docToScrape = iframeDoc || document;

    const title = getText(docToScrape, [
      'h1[data-testid="jobsearch-JobInfoHeader-title"]',
      'h1[class*="jobsearch-JobInfoHeader-title"]',
      'h2[class*="jobsearch-JobInfoHeader-title"]',
      '[class*="JobInfoHeader-title"]',
      "h1",
    ]);

    const company = getText(docToScrape, [
      '[data-testid="inlineHeader-companyName"] a',
      '[data-testid="inlineHeader-companyName"]',
      '[class*="inlineHeader-companyName"]',
      ".jobsearch-InlineCompanyRating > div:first-child",
      ".jobsearch-CompanyInfoContainer a",
      '[class*="companyName"]',
    ]);

    const location = getText(docToScrape, [
      '[data-testid="job-location"]',
      '[class*="companyLocation"]',
      '[class*="job-location"]',
      ".jobsearch-JobInfoHeader-subtitle > div:last-child",
    ]);

    const description = getMultiText(docToScrape, [
      "#jobDescriptionText",
      ".jobsearch-jobDescriptionText",
      '[class*="jobDescriptionText"]',
    ]);

    return { platform: "Indeed", title, company, location, description };
  }

  // ── Naukri ───────────────────────────────────────────────────────────────────
  function scrapeNaukri() {
    return {
      platform: "Naukri",
      title: getText(document, [
        ".jd-header-title",
        "h1.jd-header-title",
        '[class*="jd-header-title"]',
        ".job-tittle h1",
        "h1",
      ]),
      company: cleanCompanyName(getText(document, [
        ".jd-header-comp-name a",
        ".comp-name a",
        ".comp-name",
        ".companyInfo a",
        '[class*="comp-name"]',
      ])),
      location: getText(document, [
        ".loc-link",
        '[class*="loc-link"]',
        ".location",
        '[class*="location"]',
      ]),
      description: getMultiText(document, [
        ".job-desc",
        ".dang-inner-html",
        '[class*="job-desc"]',
        '[class*="jd-desc"]',
        ".jobDescriptionText",
      ]),
    };
  }

  // ── Internshala ──────────────────────────────────────────────────────────────
  function scrapeInternshala() {
    return {
      platform: "Internshala",
      title: getText(document, [
        ".profile-title",
        "h1.profile-title",
        ".heading_4_5",
        '[class*="profile-title"]',
        "h1",
      ]),
      company: getText(document, [
        ".company-name a",
        ".company_name a",
        ".company-name",
        ".company_name",
        ".internship_meta a",
      ]),
      location: getText(document, [
        ".location-link",
        ".location_link",
        '[class*="location"]',
        ".other_detail_item .item_body",
      ]),
      description: getMultiText(document, [
        "#about-internship",
        ".internship-detail",
        ".about-heading + div",
        '[class*="about-internship"]',
        '[class*="description"]',
      ]),
    };
  }

  // ── Wellfound ────────────────────────────────────────────────────────────────
  function scrapeWellfound() {
    return {
      platform: "Wellfound",
      title: getText(document, [
        'h1[class*="title"]',
        "h1[class*='jobTitle']",
        ".job-title",
        "h1",
      ]),
      company: getText(document, [
        'a[class*="company"]',
        ".company-name",
        '[class*="startup-name"]',
        'a[href*="/company/"]',
      ]),
      location: getText(document, [
        '[class*="location"]',
        ".job-location",
        '[class*="Location"]',
      ]),
      description: getMultiText(document, [
        '[class*="description"]',
        ".job-description",
        '[class*="jobDescription"]',
      ]),
    };
  }

  // ── Main scrape dispatcher ───────────────────────────────────────────────────
  function scrapeJobData() {
    const platform = getPlatform();
    let data;

    switch (platform) {
      case "LinkedIn":   data = scrapeLinkedIn();   break;
      case "Indeed":     data = scrapeIndeed();     break;
      case "Naukri":     data = scrapeNaukri();     break;
      case "Internshala":data = scrapeInternshala();break;
      case "Wellfound":  data = scrapeWellfound();  break;
      default:
        data = { platform: "Unknown", title: "", company: "", location: "", description: "" };
    }

    // Apply JSON-LD fallback if title or description was not found via DOM scrapers
    if (!data.title || !data.description) {
      const ldData = getJsonLdJobData();
      if (ldData) {
        if (!data.title) data.title = ldData.title;
        if (!data.company) data.company = ldData.company;
        if (!data.location) data.location = ldData.location;
        if (!data.description) data.description = ldData.description;
      }
    }

    // Scan for emails in description and the whole page body
    const descText = data.description || "";
    const bodyText = document.body ? document.body.innerText : "";
    const combinedEmails = [...new Set([...extractEmails(descText), ...extractEmails(bodyText)])];
    data.scrapedEmails = combinedEmails;

    // Trim description to avoid oversized payloads
    if (data.description && data.description.length > 5000) {
      data.description = data.description.substring(0, 5000);
    }

    return data;
  }

  function hasUsableJobData(data) {
    return Boolean(data && (data.title || (data.description && data.description.length > 80)));
  }

  function waitForScrapedJobData(maxAttempts = 12, delayMs = 500) {
    return new Promise((resolve) => {
      let attempt = 0;

      const run = () => {
        clickLinkedInSeeMore(getLinkedInCurrentJobContainer());
        const data = scrapeJobData();
        if (hasUsableJobData(data) || attempt >= maxAttempts) {
          resolve(data);
          return;
        }
        attempt += 1;
        setTimeout(run, delayMs);
      };

      run();
    });
  }

  // ── Message listener ─────────────────────────────────────────────────────────
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === "GET_JOB_DATA") {
      const doScrape = async () => {
        try {
          const jobData = getPlatform() === "LinkedIn"
            ? await waitForScrapedJobData()
            : scrapeJobData();
          sendResponse({ success: true, data: jobData });
        } catch (err) {
          sendResponse({ success: false, error: err.message });
        }
      };

      if (document.readyState === "complete" || document.readyState === "interactive") {
        doScrape();
      } else {
        window.addEventListener("DOMContentLoaded", doScrape, { once: true });
      }
    }
    if (message.type === "CLICK_LINKEDIN_APPLY") {
      try {
        sendResponse(clickLinkedInApply());
      } catch (err) {
        sendResponse({ success: false, error: err.message });
      }
      return true;
    }
    return true; // keep message channel open for async response
  });

})();
