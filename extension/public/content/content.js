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

  /** Try each selector in order, return the first non-empty textContent */
  function getText(selectors) {
    for (const sel of selectors) {
      try {
        const el = document.querySelector(sel);
        if (el) {
          const text = (el.textContent || el.innerText || "").trim();
          if (text) return text;
        }
      } catch (_) { /* invalid selector — skip */ }
    }
    return "";
  }

  /** Get all matching elements and join their text (useful for description blocks) */
  function getMultiText(selectors) {
    for (const sel of selectors) {
      try {
        const el = document.querySelector(sel);
        if (el) {
          const text = (el.textContent || el.innerText || "").trim();
          if (text && text.length > 50) return text; // description should be substantial
        }
      } catch (_) { /* skip */ }
    }
    return "";
  }

  // ── LinkedIn ─────────────────────────────────────────────────────────────────
  function scrapeLinkedIn() {
    // Title: h1 is the most stable LinkedIn selector
    const title =
      getText([
        ".job-details-jobs-unified-top-card__job-title h1",
        ".jobs-unified-top-card__job-title h1",
        ".topcard__title",
        "h1",
      ]) || document.querySelector("h1")?.textContent?.trim() || "";

    // Company: look for the company link near the title header
    const company = getText([
      ".job-details-jobs-unified-top-card__company-name a",
      ".job-details-jobs-unified-top-card__company-name",
      ".jobs-unified-top-card__company-name a",
      ".jobs-unified-top-card__company-name",
      ".topcard__org-name-link",
      ".topcard__flavor a",
      'a[data-tracking-control-name*="topcard__org"]',
      // Newer LinkedIn DOM — primary description container
      ".job-details-jobs-unified-top-card__primary-description-without-and-kanban-redesign a",
      ".job-details-jobs-unified-top-card__primary-description a",
    ]);

    // Location: usually the second item in the subtitle row
    const location = getText([
      ".job-details-jobs-unified-top-card__bullet",
      ".jobs-unified-top-card__bullet",
      ".topcard__flavor--bullet",
      ".job-details-jobs-unified-top-card__workplace-type",
      ".jobs-unified-top-card__workplace-type",
      ".topcard__flavor:not(.topcard__flavor--metadata)",
    ]);

    // Description: try known IDs and class patterns
    const description = getMultiText([
      "#job-details",
      ".jobs-description-content__text",
      ".jobs-description__content .jobs-box__html-content",
      ".jobs-box__html-content",
      ".job-description__content",
      ".description__text",
      '[class*="jobs-description-content"]',
      '[class*="job-description"]',
      // Fallback: any large text block in the page body
      "article",
    ]);

    return { platform: "LinkedIn", title, company, location, description };
  }

  // ── Indeed ───────────────────────────────────────────────────────────────────
  function scrapeIndeed() {
    return {
      platform: "Indeed",
      title: getText([
        'h1[data-testid="jobsearch-JobInfoHeader-title"]',
        'h1[class*="jobsearch-JobInfoHeader-title"]',
        "h1",
      ]),
      company: getText([
        '[data-testid="inlineHeader-companyName"] a',
        '[data-testid="inlineHeader-companyName"]',
        ".jobsearch-InlineCompanyRating > div:first-child",
        ".jobsearch-CompanyInfoContainer a",
        '[class*="companyName"]',
      ]),
      location: getText([
        '[data-testid="job-location"]',
        '[class*="companyLocation"]',
        ".jobsearch-JobInfoHeader-subtitle > div:last-child",
      ]),
      description: getMultiText([
        "#jobDescriptionText",
        ".jobsearch-jobDescriptionText",
        '[class*="jobDescriptionText"]',
      ]),
    };
  }

  // ── Naukri ───────────────────────────────────────────────────────────────────
  function scrapeNaukri() {
    return {
      platform: "Naukri",
      title: getText([
        ".jd-header-title",
        "h1.jd-header-title",
        '[class*="jd-header-title"]',
        ".job-tittle h1",
        "h1",
      ]),
      company: getText([
        ".jd-header-comp-name a",
        ".comp-name a",
        ".comp-name",
        ".companyInfo a",
        '[class*="comp-name"]',
      ]),
      location: getText([
        ".loc-link",
        '[class*="loc-link"]',
        ".location",
        '[class*="location"]',
      ]),
      description: getMultiText([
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
      title: getText([
        ".profile-title",
        "h1.profile-title",
        ".heading_4_5",
        '[class*="profile-title"]',
        "h1",
      ]),
      company: getText([
        ".company-name a",
        ".company_name a",
        ".company-name",
        ".company_name",
        ".internship_meta a",
      ]),
      location: getText([
        ".location-link",
        ".location_link",
        '[class*="location"]',
        ".other_detail_item .item_body",
      ]),
      description: getMultiText([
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
      title: getText([
        'h1[class*="title"]',
        "h1[class*='jobTitle']",
        ".job-title",
        "h1",
      ]),
      company: getText([
        'a[class*="company"]',
        ".company-name",
        '[class*="startup-name"]',
        'a[href*="/company/"]',
      ]),
      location: getText([
        '[class*="location"]',
        ".job-location",
        '[class*="Location"]',
      ]),
      description: getMultiText([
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

    // Trim description to avoid oversized payloads
    if (data.description && data.description.length > 5000) {
      data.description = data.description.substring(0, 5000);
    }

    return data;
  }

  // ── Message listener ─────────────────────────────────────────────────────────
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === "GET_JOB_DATA") {
      // If DOM might still be loading, wait a moment then scrape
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
