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
      } catch (e) {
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
  function scrapeLinkedIn() {
    // Title: check topcard elements first, then split-pane elements
    const title = getText(document, [
      ".job-details-jobs-unified-top-card__job-title h1",
      ".job-details-jobs-unified-top-card__job-title h2",
      ".jobs-unified-top-card__job-title h1",
      ".jobs-unified-top-card__job-title h2",
      "h1.text-display-medium",
      "h2.t-24",
      ".jobs-search__job-details h2",
      ".topcard__title",
      "h1",
    ]);

    const company = getText(document, [
      ".job-details-jobs-unified-top-card__company-name a",
      ".job-details-jobs-unified-top-card__company-name",
      ".jobs-unified-top-card__company-name a",
      ".jobs-unified-top-card__company-name",
      ".topcard__org-name-link",
      ".topcard__flavor a",
      'a[data-tracking-control-name*="topcard__org"]',
      ".job-details-jobs-unified-top-card__primary-description-without-and-kanban-redesign a",
      ".job-details-jobs-unified-top-card__primary-description a",
      ".jobs-search-job-details__company-name a",
      ".jobs-search-job-details__company-name",
    ]);

    const location = getText(document, [
      ".job-details-jobs-unified-top-card__bullet",
      ".jobs-unified-top-card__bullet",
      ".topcard__flavor--bullet",
      ".job-details-jobs-unified-top-card__workplace-type",
      ".jobs-unified-top-card__workplace-type",
      ".topcard__flavor:not(.topcard__flavor--metadata)",
      ".job-details-jobs-unified-top-card__primary-description",
    ]);

    const description = getMultiText(document, [
      "#job-details",
      ".jobs-description__content",
      ".jobs-description-content__text",
      ".jobs-box__html-content",
      ".job-description__content",
      ".description__text",
      '[class*="jobs-description-content"]',
      '[class*="job-description"]',
      "article",
    ]);

    return { platform: "LinkedIn", title, company, location, description };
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
      company: getText(document, [
        ".jd-header-comp-name a",
        ".comp-name a",
        ".comp-name",
        ".companyInfo a",
        '[class*="comp-name"]',
      ]),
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

  // ── Message listener ─────────────────────────────────────────────────────────
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === "GET_JOB_DATA") {
      const doScrape = () => {
        try {
          const jobData = scrapeJobData();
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
    return true; // keep message channel open for async response
  });

})();
