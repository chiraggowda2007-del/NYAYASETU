document.addEventListener("DOMContentLoaded", () => {
const services = [
  { id:"birth", name:"Birth Certificate", fee:30, days:7, department:"BBMP",
    process:["Submit application with proof of birth","Verify details at the ward office","Receive acknowledgement and reference number","Collect or download the approved certificate"],
    documents:["Hospital birth record or declaration","Parent identity proof","Residential address proof","Affidavit for late registration (if applicable)"] },
  { id:"income", name:"Income & Caste Certificate", fee:20, days:21, department:"Nadakacheri / Revenue Department",
    process:["Submit the application through Nadakacheri","Attach income, caste and residence records","Tehsildar or designated officer conducts verification","Collect the digitally signed certificate"],
    documents:["Applicant identity proof","Residence proof","Income proof / salary or income record","Caste/community certificate details","Passport-size photograph"] },
  { id:"learner", name:"Learner's & Driving License", fee:160, days:15, department:"RTO — Karnataka Transport",
    process:["Apply through the official transport portal","Upload documents and pay the official fee","Complete learner or driving test if applicable","Collect or download the digital license"],
    documents:["Identity and address proof","Age proof","Medical form (if required)","Passport-size photograph","Existing learner license for permanent test"] },
  { id:"khata", name:"Khata Transfer / Property Tax", fee:250, days:30, department:"BBMP Revenue",
    process:["Submit Khata transfer application","Attach sale and tax records","BBMP verifies ownership and property records","Receive approved transfer acknowledgement"],
    documents:["Registered sale deed","Previous Khata certificate and extract","Latest property tax receipt","Owner identity and address proof","Possession or title documents"] },
  { id:"water", name:"BWSSB Water Connection", fee:500, days:30, department:"BWSSB",
    process:["Submit the new connection application","Technical feasibility check at the property","Approve the estimate and beneficiary details","Deposit, meter installation and connection"],
    documents:["Property ownership or tenancy proof","Identity proof","Latest property tax receipt","Approved building plan or survey sketch","No-objection certificate (if required)"] }
];

const offices = [
  { name:"Indiranagar RTO KA-03", area:"East Zone", onTime:94, bribe:92, avg:12, resolved:1280, rating:"excellent" },
  { name:"Jayanagar BBMP Ward Office", area:"South Zone", onTime:88, bribe:86, avg:14, resolved:960, rating:"excellent" },
  { name:"Koramangala Nadakacheri", area:"South Zone", onTime:81, bribe:78, avg:18, resolved:740, rating:"good" },
  { name:"Whitefield Sub-Registrar", area:"East Zone", onTime:72, bribe:68, avg:21, resolved:510, rating:"needs-improvement" },
  { name:"Malleshwaram BWSSB", area:"North Zone", onTime:84, bribe:80, avg:16, resolved:685, rating:"good" },
  { name:"Yelahanka Tahsildar", area:"North Zone", onTime:90, bribe:88, avg:13, resolved:820, rating:"excellent" }
];

let reportFeed = JSON.parse(localStorage.getItem("nyayasetuReports") || "null") || [
  { id:"NS-260412-4831", office:"Koramangala", area:"Koramangala", issue:"Unexplained Delay", service:"BWSSB Water Connection", text:"Application moved to pending without a reason.", time:"18 min ago", status:"Under Review", photo:false, audio:false },
  { id:"NS-260411-2718", office:"Indiranagar", area:"Indiranagar", issue:"Forced Middleman", service:"Driving License", text:"Applicant was told agency processing was mandatory.", time:"1 hr ago", status:"Submitted", photo:false, audio:false },
  { id:"NS-260410-1654", office:"Jayanagar", area:"Jayanagar", issue:"Refused Receipt", service:"Khata Transfer", text:"Informal payment was requested without a printed receipt.", time:"3 hrs ago", status:"Resolved", photo:false, audio:false }
];

reportFeed = reportFeed.map(item => item.id ? item : { ...item, id:`NS-${Date.now().toString().slice(-8)}`, status:"Submitted" });

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function populateSelects() {
  const options = services.map(s => `<option value="${s.id}">${s.name}</option>`).join("");
  $("#service-select").innerHTML = options;
  $("#sla-service").innerHTML = options;
  $("#report-service").innerHTML = options;
}

function renderService(id) {
  const service = services.find(s => s.id === id) || services[0];
  $("#service-details").innerHTML = `
    <div class="service-head">
      <div><h3>${service.name}</h3><p>${service.department}</p></div>
      <div class="fee-block"><strong>${service.fee === 0 ? "Free" : `₹${service.fee}`}</strong><span>Official fee</span></div>
    </div>
    <div class="service-meta">
      <div class="meta-box"><span>Legal processing time</span><strong>${service.days} working days</strong></div>
      <div class="meta-box"><span>Escalation authority</span><strong>Designated SLA Officer</strong></div>
    </div>
    <div class="process-checklist">
      <div><h4 class="subheading">Step-by-step process</h4><ol class="process-list">${service.process.map(step => `<li>${step}</li>`).join("")}</ol></div>
      <div><h4 class="subheading">Interactive document checklist</h4><ul class="checklist">${service.documents.map((doc, i) => `<li><label><input type="checkbox" id="doc-${i}"><span>${doc}</span></label></li>`).join("")}</ul></div>
    </div>`;
}

function workingDaysElapsed(startDate) {
  const start = new Date(`${startDate}T00:00:00`);
  const today = new Date();
  today.setHours(0,0,0,0);
  if (start > today) return 0;
  let count = 0;
  const cursor = new Date(start);
  while (cursor < today) {
    const day = cursor.getDay();
    if (day !== 0 && day !== 6) count++;
    cursor.setDate(cursor.getDate() + 1);
  }
  return count;
}

function calculateSLA(event) {
  event.preventDefault();
  const service = services.find(s => s.id === $("#sla-service").value);
  const date = $("#submission-date").value;
  const ref = $("#reference-number").value.trim();
  const elapsed = workingDaysElapsed(date);
  const overdue = elapsed > service.days;
  const excess = overdue ? elapsed - service.days : 0;
  const statusText = overdue ? `Overdue by ${excess} day${excess === 1 ? "" : "s"}` : "On Time";

  let letter = "";
  if (overdue) {
    letter = `To,<br>The Designated Grievance / SLA Officer<br>${service.department}<br><br>Subject: Delay in ${service.name} — Application ${ref}<br><br>Respected Sir/Madam,<br><br>I submitted the above application on ${date}. As per the published Citizen Charter, ${service.name} should be processed within ${service.days} working days. The application is currently ${excess} working day(s) beyond the stipulated time.<br><br>I request an immediate status update, processing of the application, and written reasons for the delay. Please treat this as a formal escalation under the applicable Citizen Charter and RTI provisions.<br><br>Reference: ${ref}<br>Yours faithfully,<br>Citizen (identity withheld)`;
  }

  const compensation = overdue ? Math.min(500, excess * 20) : 0;

  $("#sla-output").innerHTML = `
    <div class="compensation-estimator"><span>Estimated Sakala Delay Compensation</span><strong id="compensation-value">₹${compensation}</strong><small>₹20 per overdue working day, capped at ₹500</small></div>
    <div class="sla-output-body">
    <div class="status-head"><div><h3>${service.name}</h3><small>Reference ${ref}</small></div><span class="status-badge ${overdue ? "overdue" : "on-time"}">${overdue ? "!" : "✓"} ${statusText}</span></div>
    <div class="sla-summary"><div><span>Elapsed</span><strong>${elapsed} working days</strong></div><div><span>Legal limit</span><strong>${service.days} working days</strong></div><div><span>Submitted</span><strong>${new Date(`${date}T00:00:00`).toLocaleDateString("en-IN")}</strong></div></div>
    ${overdue ? `<div class="letter-box"><h4>Formal Citizen Charter delay escalation</h4><pre id="letter-text">${letter}<br>Statutory compensation estimate: ₹${compensation} (₹20 per overdue working day, capped at ₹500).</pre><button class="copy-btn" id="copy-letter" type="button">⧉ Copy Letter</button></div>` : `<div class="official-note"><span>✓</span><div><strong>Within published timeline</strong><small>You may continue following up with the application reference.</small></div></div>`}
    </div>`;

  const copyBtn = $("#copy-letter");
  if (copyBtn) copyBtn.addEventListener("click", () => copyText($("#letter-text").innerText));
}

function renderReports() {
  $("#report-feed").innerHTML = reportFeed.map((item, i) => `
    <article class="feed-item"><div class="feed-avatar">A${i + 1}</div><div>
      <h4>${item.issue}</h4><p>${item.text || "Citizen reported an issue requiring review."}</p>
      <div class="feed-meta"><span>${item.office} · ${item.service}</span><span class="verified">✓ ${item.status || "Submitted"} · ${item.time}</span></div>
      <button class="track-reference" type="button" data-reference="${item.id}">Reference ${item.id}</button>
      ${(item.photo || item.audio) ? `<div class="evidence-badges">${item.photo ? '<span>📷 Photo</span>' : ''}${item.audio ? '<span>🎙 Audio</span>' : ''}</div>` : ''}
    </div></article>`).join("");
  $$(".track-reference").forEach(button => button.addEventListener("click", () => {
    $("#report-reference").value = button.dataset.reference;
    trackReport();
  }));
}

function trackReport() {
  const reference = $("#report-reference").value.trim().toUpperCase();
  const result = $("#tracking-result");
  const report = reportFeed.find(item => item.id === reference || item.shield === reference);
  if (!reference) {
    result.innerHTML = '<p class="tracker-empty">Enter a report reference number.</p>'; return;
  }
  if (!report) {
    result.innerHTML = '<div class="tracker-card tracker-not-found"><strong>No matching report found</strong><span>Check the reference number and try again.</span></div>'; return;
  }
  const status = report.status || "Submitted";
  const underReview = status === "Under Review" || status === "Resolved";
  const resolved = status === "Resolved";
  result.innerHTML = `<div class="tracker-card"><div class="tracker-title"><div><small>REPORT</small><strong>${report.id}</strong></div><span class="tracker-status ${resolved ? "resolved" : ""}">${status}</span></div><div class="tracker-timeline"><div class="done"><i>✓</i><span>Submitted</span></div><div class="${underReview ? "done" : ""}"><i>${underReview ? "✓" : "2"}</i><span>Under review</span></div><div class="${resolved ? "done" : ""}"><i>${resolved ? "✓" : "3"}</i><span>Resolved</span></div></div></div>`;
}

function renderOffices(filter="all", zone="all") {
  let filtered = filter === "all" ? offices : offices.filter(o => o.rating === filter);
  if (zone !== "all") filtered = filtered.filter(o => o.area === zone);
  $("#office-scorecard").innerHTML = `
    <div class="table-head"><span>Public office</span><span>On-time delivery</span><span>Bribe-free score</span><span>Average approval</span><span>Resolved reports</span><span>Rating</span></div>
    ${filtered.map(o => `<div class="office-row">
      <div class="office-name"><div class="office-icon">⌂</div><div><strong>${o.name}</strong><small>${o.area}</small></div></div>
      <div class="metric"><strong>${o.onTime}%</strong><span>on-time delivery</span></div>
      <div class="metric"><strong>${o.bribe}/100</strong><span>bribe-free score</span></div>
      <div class="metric"><strong>${o.avg} days</strong><span>average approval</span></div>
      <div class="metric"><strong>${o.resolved}</strong><span>reports resolved</span></div>
      <span class="rating-pill ${o.rating}">${o.rating === "needs-improvement" ? "Needs improvement" : o.rating[0].toUpperCase()+o.rating.slice(1)}</span>
    </div>`).join("")}`;
}

async function copyText(text) {
  try { await navigator.clipboard.writeText(text.replace(/<br>/g,"\n")); showToast("Letter copied to clipboard"); }
  catch { showToast("Copy unavailable — select the letter text"); }
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2200);
}

function setupNavigation() {
  const menu = $(".menu-toggle");
  menu.addEventListener("click", () => {
    const open = $(".nav-links").classList.toggle("open");
    menu.setAttribute("aria-expanded", String(open));
  });
  $$(".nav-links a").forEach(link => link.addEventListener("click", () => {
    $(".nav-links").classList.remove("open");
    menu.setAttribute("aria-expanded","false");
  }));
  $("#contrast-toggle").addEventListener("click", event => {
    const active = document.body.classList.toggle("high-contrast");
    event.currentTarget.setAttribute("aria-pressed", String(active));
  });
  $("#language-select").addEventListener("change", event => {
    const labels = { en:"Language set to English", kn:"ಭಾಷೆಯನ್ನು ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಲಾಗಿದೆ", hi:"भाषा हिंदी में बदली गई" };
    showToast(labels[event.target.value]);
  });
}

function setupSearch() {
  $("#service-select").addEventListener("change", event => renderService(event.target.value));
  $("#service-search").addEventListener("input", event => {
    const query = event.target.value.trim().toLowerCase();
    const match = services.find(s => s.name.toLowerCase().includes(query));
    if (match) { $("#service-select").value = match.id; renderService(match.id); }
  });
}

const translations = {
  en: {
    langName:"English", citizenFirst:"Citizen-first public service", clearRules:"Clear rules.", zeroBribes:"Zero bribes.", heroLead:"Know the exact fee, required documents and legal timeline—before you step into an office.", findDetails:"Find service details", reportIssue:"Report an issue", finder:"Official Fee & Document Finder", sla:"SLA Delay & Escalation", report:"Anonymous Citizen Reports", offices:"Office Transparency Scorecard", rights:"Know Your Rights & Legal Aid", search:"Search service", submitReport:"Submit anonymous report", anonymousMode:"Verified Anonymous Mode", anonymousHint:"Your identity will not be displayed", feeFinder:"Fee Finder", trackSla:"Track SLA", reportNav:"Report Issue", officeNav:"Offices", rightsNav:"Know Rights", voiceConfirm:"Opening the requested section.", helplines:"Official helpline contacts"
  },
  kn: {
    langName:"ಕನ್ನಡ", citizenFirst:"ನಾಗರಿಕರನ್ನು ಕೇಂದ್ರಿಸಿ ಮಾಡಿದ ಸೇವೆ", clearRules:"ಸ್ಪಷ್ಟ ನಿಯಮಗಳು.", zeroBribes:"ಲಂಚವಿಲ್ಲ.", heroLead:"ಕಚೇರಿಗೆ ಹೋಗುವ ಮೊದಲೇ ನಿಖರ ಶುಲ್ಕ, ದಾಖಲೆಗಳು ಮತ್ತು ಕಾನೂನುಬದ್ಧ ಸಮಯ ತಿಳಿಯಿರಿ.", findDetails:"ಸೇವಾ ವಿವರಗಳನ್ನು ನೋಡಿ", reportIssue:"ಸಮಸ್ಯೆ ವರದಿ ಮಾಡಿ", finder:"ಅಧಿಕೃತ ಶುಲ್ಕ ಮತ್ತು ದಾಖಲೆ ಹುಡುಕುವಿಕೆ", sla:"SLA ವಿಳಂಬ ಮತ್ತು ಉನ್ನತಾಧಿಕಾರಿಗೆ ಸಲ್ಲಿಕೆ", report:"ಅನಾಮಧೇಯ ನಾಗರಿಕ ವರದಿಗಳು", offices:"ಕಚೇರಿ ಪಾರದರ್ಶಕತಾ ಅಂಕಪಟ್ಟಿ", rights:"ನಿಮ್ಮ ಹಕ್ಕುಗಳು ಮತ್ತು ಕಾನೂನು ನೆರವು", search:"ಸೇವೆಯನ್ನು ಹುಡುಕಿ", submitReport:"ಅನಾಮಧೇಯ ವರದಿ ಸಲ್ಲಿಸಿ", anonymousMode:"ಪರಿಶೀಲಿತ ಅನಾಮಧೇಯ ವಿಧಾನ", anonymousHint:"ನಿಮ್ಮ ಗುರುತು ಪ್ರದರ್ಶಿಸಲಾಗುವುದಿಲ್ಲ", feeFinder:"ಶುಲ್ಕ ಹುಡುಕಾಟ", trackSla:"SLA ಪತ್ತೆ", reportNav:"ಸಮಸ್ಯೆ ವರದಿ", officeNav:"ಕಚೇರಿಗಳು", rightsNav:"ಹಕ್ಕುಗಳು", voiceConfirm:"ಕೋರಿದ ವಿಭಾಗವನ್ನು ತೆರೆಯಲಾಗುತ್ತಿದೆ.", helplines:"ಅಧಿಕೃತ ಸಹಾಯವಾಣಿ"
  },
  hi: {
    langName:"हिंदी", citizenFirst:"नागरिक-केंद्रित सार्वजनिक सेवा", clearRules:"स्पष्ट नियम।", zeroBribes:"जीरो रिश्वत।", heroLead:"कार्यालय जाने से पहले सही शुल्क, आवश्यक दस्तावेज़ और कानूनी समय सीमा जानें।", findDetails:"सेवा विवरण देखें", reportIssue:"समस्या रिपोर्ट करें", finder:"आधिकारिक शुल्क और दस्तावेज़ खोजक", sla:"SLA विलंब और अपील", report:"गुमनाम नागरिक रिपोर्ट", offices:"कार्यालय पारदर्शिता स्कोरकार्ड", rights:"अपने अधिकार और कानूनी सहायता जानें", search:"सेवा खोजें", submitReport:"गुमनाम रिपोर्ट भेजें", anonymousMode:"सत्यापित गुमनाम मोड", anonymousHint:"आपकी पहचान प्रदर्शित नहीं होगी", feeFinder:"शुल्क खोजक", trackSla:"SLA देखें", reportNav:"रिपोर्ट करें", officeNav:"कार्यालय", rightsNav:"अपने अधिकार", voiceConfirm:"अनुरोधित अनुभाग खोला जा रहा है।", helplines:"आधिकारिक हेल्पलाइन"
  }
};

let activeLanguage = localStorage.getItem("nyayasetuLanguage") || "en";

function applyTranslations(lang) {
  activeLanguage = lang;
  localStorage.setItem("nyayasetuLanguage", lang);
  document.documentElement.lang = lang === "kn" ? "kn" : lang === "hi" ? "hi" : "en";
  const t = translations[lang];
  $(".hero .eyebrow").innerHTML = `<span class="pulse-dot"></span> ${t.citizenFirst}`;
  $(".hero h1").innerHTML = `${t.clearRules}<br><span>${t.zeroBribes}</span>`;
  $(".hero-lead").textContent = t.heroLead;
  $(".hero-actions .btn-primary").innerHTML = `${t.findDetails} <span>→</span>`;
  $(".hero-actions .btn-ghost").textContent = t.reportIssue;
  $("#finder .section-heading h2").textContent = t.finder;
  $("#sla .section-heading h2").textContent = t.sla;
  $("#report .section-heading h2").textContent = t.report;
  $("#offices .section-heading h2").textContent = t.offices;
  $("#rights .section-heading h2").textContent = t.rights;
  $("[for='service-search']").textContent = t.search;
  $("[for='anonymous-toggle']");
  const navLabels = [t.feeFinder,t.trackSla,t.reportNav,t.officeNav,t.rightsNav];
  $$(".nav-links a").forEach((link,i) => link.textContent = navLabels[i]);
  const submit = $("#report-form button[type='submit']");
  if (submit) submit.textContent = t.submitReport;
  const anon = $("[data-i18n='anonymousMode']");
  if (anon) anon.textContent = t.anonymousMode;
  const anonHint = $("[data-i18n='anonymousHint']");
  if (anonHint) anonHint.textContent = t.anonymousHint;
  showToast(`${t.langName}`);
}

function speak(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = activeLanguage === "kn" ? "kn-IN" : activeLanguage === "hi" ? "hi-IN" : "en-IN";
  utterance.rate = 0.92;
  window.speechSynthesis.speak(utterance);
}

function setupVoiceGuide() {
  $("#voice-button").addEventListener("click", () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return showToast("Voice recognition is not supported in this browser");
    const recognition = new SpeechRecognition();
    recognition.lang = activeLanguage === "kn" ? "kn-IN" : activeLanguage === "hi" ? "hi-IN" : "en-IN";
    recognition.interimResults = false;
    $("#voice-button").classList.add("listening");
    recognition.onresult = event => {
      const phrase = event.results[0][0].transcript.toLowerCase();
      const route = [
        {keys:["fee","ಶುಲ್ಕ","शुल्क"],id:"finder"},{keys:["delay","sla","ವಿಳಂಬ","देरी"],id:"sla"},
        {keys:["report","ದೂರು","शिकायत"],id:"report"},{keys:["score","office","ಕಚೇರಿ","स्कोर","कार्यालय"],id:"offices"},
        {keys:["rights","ಹಕ್ಕು","अधिकार"],id:"rights"}
      ].find(route => route.keys.some(key => phrase.includes(key)));
      if (route) {
        document.querySelector(`#${route.id}`).scrollIntoView({behavior:"smooth"});
        speak(translations[activeLanguage].voiceConfirm);
      } else speak(activeLanguage === "kn" ? "ದಯವಿಟ್ಟು ಮರುಹೇಳಿ." : activeLanguage === "hi" ? "कृपया फिर से कहें।" : "Please repeat the section name.");
    };
    recognition.onend = () => $("#voice-button").classList.remove("listening");
    recognition.start();
  });
}

function setupAccessibilityAndFilters() {
  $("#text-toggle").addEventListener("click", event => {
    const active = document.body.classList.toggle("large-text");
    event.currentTarget.setAttribute("aria-pressed", String(active));
  });
  $("#language-select").value = activeLanguage;
  $("#language-select").addEventListener("change", event => applyTranslations(event.target.value));
  const applyOfficeFilters = () => renderOffices($("#rating-filter").value, $("#zone-filter").value);
  $("#rating-filter").addEventListener("change", applyOfficeFilters);
  $("#zone-filter").addEventListener("change", applyOfficeFilters);
  applyTranslations(activeLanguage);
}

populateSelects();
renderService("birth");
renderReports();
renderOffices();
setupNavigation();
setupSearch();
setupEvidence();
setupVoiceGuide();
setupAccessibilityAndFilters();
$("#sla-form").addEventListener("submit", calculateSLA);
$("#report-form").addEventListener("submit", event => {
  event.preventDefault();
  const photo = $("#photo-evidence").files.length > 0;
  const audio = $("#audio-evidence").files.length > 0 || Boolean($("#audio-preview").dataset.recorded);
  const now = new Date();
  const dateCode = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth()+1).padStart(2,"0")}${String(now.getDate()).padStart(2,"0")}`;
  const reference = `NS-${dateCode}-${String(Math.floor(1000 + Math.random()*9000))}`;
  const shield = `SHIELD-${Math.random().toString(36).slice(2,6).toUpperDigits?.() || Math.random().toString(36).slice(2,6).toUpperCase()}-KA`;
  reportFeed.unshift({
    id:reference,
    office: $("#office-name").value,
    issue: $("#issue-type").value,
    service: services.find(s => s.id === $("#report-service").value).name,
    text: $("#report-description").value.trim(),
    time:"Just now",
    status:"Submitted",
    verification:"Pending",
    photo,
    audio,
    photoData: $("#photo-preview").dataset.data || null,
    audioData: $("#audio-preview").dataset.recorded || null,
    shield
  });
  localStorage.setItem("nyayasetuReports", JSON.stringify(reportFeed));
  showToast(`Report submitted: ${reference}`);
  if ($("#latest-shield")) $("#latest-shield").textContent = shield;
  $("#report-reference").value = shield;
  localStorage.setItem("nyayasetuLastShield", shield);
  $("#report-form").reset();
  $("#photo-preview").hidden = true;
  $("#audio-preview").hidden = true;
  delete $("#audio-preview").dataset.recorded;
  renderReports();
  trackReport();
});

$("#track-report").addEventListener("click", trackReport);
$("#report-reference").addEventListener("keydown", event => { if (event.key === "Enter") trackReport(); });

const today = new Date();
const defaultDate = new Date(today);
defaultDate.setDate(today.getDate() - 12);
$("#submission-date").value = defaultDate.toISOString().split("T")[0];

let selectedRole = null;
let captchaValue = 12;

function openLogin(role) {
  selectedRole = role;
  $$("[data-role]").forEach(card => {
    card.classList.toggle("active", card.dataset.role === role);
    card.setAttribute("aria-pressed", String(card.dataset.role === role));
  });
  $("#role-screen").hidden = true;
  $("#login-screen").hidden = false;
  requestAnimationFrame(() => $("#login-id")?.focus());
}

function enterApp(role) {
  $("#login-screen").hidden = true;
  $("#role-screen").hidden = true;
  document.body.classList.remove("admin-session","user-session");
  document.body.classList.add(role === "admin" ? "admin-session" : "user-session");
  const email = $("#login-id").value.trim();
  const name = email.split("@")[0].replace(/[._]/g," ").replace(/\b\w/g,c=>c.toUpperCase());
  const profile = document.createElement("span");
  profile.className = "google-profile-pill";
  profile.innerHTML = `<b>${name.slice(0,1)||"C"}</b><span>${name}<small>${role === "admin" ? "ADMIN" : "CITIZEN"} · ${email}</small></span>`;
  const old = $(".google-profile-pill");
  if (old) old.remove();
  $(".nav-actions").prepend(profile);
  localStorage.setItem("nyayasetuRole", role);
  localStorage.setItem("nyayasetuProfile", JSON.stringify({name,email,role}));
  $("#account-button").textContent = role === "admin" ? "Admin" : "Citizen";
  showToast(role === "admin" ? "Google-verified admin session active" : "Google-verified citizen session active");
  renderImpact();
  renderAdminReports();
  if (role === "admin") $("#admin-dashboard").scrollIntoView({behavior:"smooth"});
}

$("#demo-citizen")?.addEventListener("click", () => window.quickDemoLogin("user"));
$("#demo-admin")?.addEventListener("click", () => window.quickDemoLogin("admin"));
document.querySelectorAll('[data-role]').forEach(button => button.addEventListener("click", () => window.selectRole(button.dataset.role)));

$("#login-form").addEventListener("submit", event => {
  event.preventDefault();
  const email = $("#login-id").value.trim();
  const password = $("#login-password").value;
  const validDomain = /^[^\s@]+@(gmail\.com|googlemail\.com|karnataka\.gov\.in)$/i.test(email);
  const roleMatches = selectedRole === "admin" ? /karnataka\.gov\.in$/i.test(email) : /gmail\.com|googlemail\.com/i.test(email);
  if (!validDomain || !roleMatches || password.length < 6) {
    $("#verification-state").innerHTML = '<span class="verify-error">❌ Credential or role mismatch</span>'; return;
  }
  $("#verification-state").innerHTML = '<span class="verify-loading">◌ Verifying Google credentials...</span>';
  setTimeout(() => {
    $("#verification-state").innerHTML = '<span class="verify-success">✓ Identity verified</span>'; 
    setTimeout(() => enterApp(selectedRole), 550);
  }, 900);
});

let activeEvidenceId = null;

function saveReports() {
  localStorage.setItem("nyayasetuReports", JSON.stringify(reportFeed));
  renderImpact();
  updateSdgMatrix();
  renderReports();
  renderAdminReports();
}

function renderImpact() {
  const total = reportFeed.length;
  const pending = reportFeed.filter(r => !["Verified","Squad Dispatched","Resolved"].includes(r.status)).length;
  const active = reportFeed.filter(r => r.status === "Squad Dispatched").length;
  const resolved = reportFeed.filter(r => r.status === "Resolved").length;
  $("#kpi-total").textContent = total;
  $("#kpi-pending").textContent = pending;
  $("#kpi-active").textContent = active;
  $("#kpi-resolved").textContent = resolved;
}

function openEvidence(id) {
  activeEvidenceId = id;
  const report = reportFeed.find(r => r.id === id);
  if (!report) return;
  $("#evidence-modal").hidden = false;
  $("#drawer-title").textContent = `${report.issue} · ${report.id}`;
  $("#drawer-details").innerHTML = `<div class="drawer-status">${report.status || "Submitted"}</div><strong>${report.office}</strong><p>${report.service}</p><p>${report.text || "Citizen evidence submitted for review."}</p><small>Evidence: ${report.photo ? "Photo attached" : "No photo"} · ${report.audio ? "Audio attached" : "No audio"}</small>`;
  $("#drawer-photo").innerHTML = report.photoData ? `<img src="${report.photoData}" alt="Complaint photo evidence">` : "No photo uploaded";
  $("#drawer-audio").innerHTML = report.audioData ? `<audio controls src="${report.audioData}"></audio>` : "No audio recording";
  $("#verification-action").value = report.verification || "Needs Field Check";
}

function closeEvidence() { $("#evidence-modal").hidden = true; }

function updateEvidenceStatus(status) {
  const report = reportFeed.find(r => r.id === activeEvidenceId);
  if (!report) return;
  report.verification = status;
  report.status = status === "Verified" ? "Verified" : status;
  saveReports();
  trackReport();
}

$("#verification-action").addEventListener("change", event => updateEvidenceStatus(event.target.value));
$("#close-evidence").addEventListener("click", closeEvidence);
$("#evidence-modal").addEventListener("click", event => { if (event.target === $("#evidence-modal")) closeEvidence(); });

$("#dispatch-team").addEventListener("click", () => {
  const report = reportFeed.find(r => r.id === activeEvidenceId);
  if (!report) return;
  report.status = "Squad Dispatched";
  report.verification = $("#verification-action").value;
  report.team = $("#drawer-team").value;
  report.teamNote = $("#drawer-note").value.trim();
  report.dispatchedAt = new Date().toISOString();
  saveReports();
  showToast(`${report.team} dispatched`);
  closeEvidence();
});

$("#solve-directly").addEventListener("click", () => {
  const report = reportFeed.find(r => r.id === activeEvidenceId);
  if (!report) return;
  report.status = "Resolved";
  report.verification = $("#verification-action").value;
  report.team = $("#drawer-team").value;
  report.teamNote = $("#drawer-note").value.trim() || "Verified action completed by assigned squad.";
  report.resolvedAt = new Date().toISOString();
  report.turnaround = report.dispatchedAt ? Math.max(1, Math.ceil((new Date(report.resolvedAt)-new Date(report.dispatchedAt))/3600000)) + " hours" : "Same-day closure";
  saveReports();
  const receiptId = `CLR-${report.id.replace("NS-","")}-${Math.floor(100+Math.random()*899)}`;
  $("#resolution-content").innerHTML = `<div class="closure-seal">✓</div><span class="section-kicker">Digital Resolution Receipt</span><h2>Case Resolved</h2><div class="receipt-grid"><div><small>Receipt ID</small><strong>${receiptId}</strong></div><div><small>Complaint</small><strong>${report.id}</strong></div><div><small>Assigned squad</small><strong>${report.team}</strong></div><div><small>Verification</small><strong>${report.verification}</strong></div><div><small>Turnaround</small><strong>${report.turnaround}</strong></div><div><small>Resolution note</small><strong>${report.teamNote}</strong></div></div><button type="button" id="print-receipt">Print / Save Receipt</button>`;
  $("#resolution-modal").hidden = false;
  $("#print-receipt").addEventListener("click", () => window.print());
  closeEvidence();
});

$("#close-resolution").addEventListener("click", () => $("#resolution-modal").hidden = true);

function renderAdminReports() {
  const list = $("#admin-report-list");
  const select = $("#team-report");
  if (!list || !select) return;
  const rows = reportFeed.map((item) => `<article class="admin-report"><div class="risk-ring ${item.status === "Resolved" ? "resolved" : item.status === "Squad Dispatched" ? "high" : ""}">${item.status === "Resolved" ? "DONE" : item.status === "Squad Dispatched" ? "TEAM" : "NEW"}</div><div><strong>${item.issue}</strong><p>${item.office} · ${item.service}</p><small>${item.id} · ${item.status || "Submitted"}</small></div><button type="button" data-evidence="${item.id}">Inspect evidence</button></article>`).join("");
  list.innerHTML = `<h3>All citizen reports</h3>${rows}`;
  select.innerHTML = reportFeed.map(item => `<option value="${item.id}">${item.issue} — ${item.id}</option>`).join("");
  $$("[data-evidence]").forEach(button => button.addEventListener("click", () => openEvidence(button.dataset.evidence)));
  $("#admin-open-count").textContent = reportFeed.length;
  $("#admin-risk-count").textContent = reportFeed.filter(r => r.status === "Submitted").length;
  renderImpact();
}

$("#reset-demo").addEventListener("click", () => {
  if (!confirm("Reset all NyayaSetu reports and demo activity?")) return;
  localStorage.removeItem("nyayasetuReports");
  localStorage.removeItem("nyayasetuProfile");
  location.reload();
});

$("#account-button").addEventListener("click", () => {
  document.body.classList.remove("admin-session","user-session");
  localStorage.removeItem("nyayasetuRole");
  $("#role-screen").hidden = false;
  $("#login-screen").hidden = true;
  $("#account-button").textContent = "Switch role";
});
function setupEvidence() {
  const photoInput = $("#photo-evidence");
  const audioInput = $("#audio-evidence");
  const photoPreview = $("#photo-preview");
  const audioPreview = $("#audio-preview");
  const recordButton = $("#record-button");

  if (photoInput && photoPreview) photoInput.addEventListener("change", event => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { photoPreview.src = reader.result; photoPreview.dataset.data = reader.result; photoPreview.hidden = false; };
    reader.readAsDataURL(file);
  });

  if (audioInput && audioPreview) audioInput.addEventListener("change", event => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { audioPreview.src = reader.result; audioPreview.hidden = false; };
    reader.readAsDataURL(file);
  });

  if (!recordButton) return;
  let recorder = null;
  let chunks = [];
  let timer = null;
  recordButton.addEventListener("click", async () => {
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
      clearInterval(timer);
      recordButton.textContent = "● Record Voice Note";
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) return showToast("Voice recording is not supported");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio:true});
      chunks = [];
      recorder = new MediaRecorder(stream);
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = () => {
        const blob = new Blob(chunks, {type:"audio/webm"});
        const reader = new FileReader();
        reader.onload = () => { if (audioPreview) { audioPreview.src = reader.result; audioPreview.dataset.recorded = reader.result; audioPreview.hidden = false; } };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach(track => track.stop());
      };
      recorder.start();
      let seconds = 0;
      recordButton.textContent = "■ 00:00 Stop Recording";
      timer = setInterval(() => {
        seconds++;
        recordButton.textContent = `■ ${String(Math.floor(seconds/60)).padStart(2,"0")}:${String(seconds%60).padStart(2,"0")} Stop Recording`;
      }, 1000);
    } catch { showToast("Microphone permission is required"); }
  });
}
setupEvidence();

window.selectRole = function(role) {
  openLogin(role);
};

window.verifyGoogleLogin = function() {
  const form = $("#login-form");
  if (form) form.requestSubmit();
};

window.quickDemoLogin = function(role) {
  selectedRole = role;
  if (role === "admin") {
    $("#login-id").value = "nodal.officer@karnataka.gov.in";
    $("#login-password").value = "AdminDemo123";
  } else {
    $("#login-id").value = "lakshmi.citizen@gmail.com";
    $("#login-password").value = "CitizenDemo123";
  }
  enterApp(role);
};

document.querySelectorAll('[data-lang]').forEach(button => button.addEventListener('click', () => {
  document.querySelectorAll('[data-lang]').forEach(item => item.classList.toggle('active', item === button));
  $("#language-select").value = button.dataset.lang;
  applyTranslations(button.dataset.lang);
}));

document.querySelectorAll('[data-speak]').forEach(button => button.addEventListener('click', () => speak(button.dataset.speak)));

$("#taskbar-toggle")?.addEventListener("click", () => {
  const bar = $("#side-taskbar");
  const collapsed = bar.classList.toggle("collapsed");
  $("#taskbar-toggle").setAttribute("aria-expanded", String(!collapsed));
  $("#taskbar-toggle").textContent = collapsed ? "›" : "‹";
});

const spySections = $$("[data-section]").map(link => link.dataset.section).filter(Boolean);
function updateScrollSpy() {
  let active = spySections[0];
  spySections.forEach(id => {
    const section = document.getElementById(id);
    if (section && section.getBoundingClientRect().top < 180) active = id;
  });
  $$(".taskbar-links a").forEach(link => link.classList.toggle("active", link.dataset.section === active));
}
window.addEventListener("scroll", updateScrollSpy, {passive:true});

function updateSdgMatrix() {
  if ($("#sdg-165")) $("#sdg-165").textContent = `${reportFeed.length} reports`;
  if ($("#sdg-1610")) $("#sdg-1610").textContent = `${reportFeed.filter(r=>r.status === "Resolved").length} resolved`;
}

if (document.referrer === "") {
  localStorage.removeItem("nyayasetuRole");
  document.body.classList.remove("admin-session","user-session");
}
if ($("#role-screen")) $("#role-screen").hidden = false;
if ($("#login-screen")) $("#login-screen").hidden = true;
});
