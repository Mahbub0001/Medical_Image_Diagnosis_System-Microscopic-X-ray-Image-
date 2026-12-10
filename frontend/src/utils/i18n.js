import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

const translations = {
  en: {
    // Navigation & Chrome
    "nav.brandTagline": "Clinical AI Screening",
    "nav.dashboard": "Dashboard",
    "nav.bloodSmear": "Blood Smear",
    "nav.lungXray": "Lung X-Ray",
    "nav.history": "History",
    "nav.models": "AI & Validation",
    "nav.serverApi": "Server API",
    "nav.lightMode": "Light Mode",
    "nav.darkMode": "Dark Mode",
    "nav.language": "বাংলা (BN)",
    "nav.languageTitle": "Switch language to Bengali",

    // Clinical Disclaimer
    "disclaimer.badge": "Clinical Decision Support",
    "disclaimer.text":
      "BioLens AI outputs are intended for preliminary screening and decision support only. All findings must be reviewed and confirmed by a qualified clinician or pathologist.",

    // Common
    "common.loading": "Loading...",
    "common.loadingPage": "Loading clinical module...",
    "common.error": "An error occurred",
    "common.confidence": "Confidence",
    "common.riskLevel": "Risk Level",
    "common.certainty": "Diagnostic Certainty",
    "common.patientName": "Patient Name",
    "common.patientPhone": "Phone Number",
    "common.downloadReport": "Download PDF Report",
    "common.close": "Close",

    // Dashboard
    "dashboard.title": "Clinical Overview",
    "dashboard.subtitle": "Multi-modal diagnostic screening across hematology and chest radiography",
    "dashboard.totalTests": "Total Screenings",
    "dashboard.malaria": "Malaria",
    "dashboard.anemia": "Anemia",
    "dashboard.leukemia": "Leukemia",
    "dashboard.lungXray": "Lung X-Ray",
    "dashboard.recentTitle": "Latest Screening Result",
    "dashboard.quickActions": "Quick Actions",
    "dashboard.startBlood": "Analyze Blood Smear",
    "dashboard.startLung": "Analyze Chest X-Ray",
    "dashboard.viewModels": "AI Architecture & Validation",

    // Blood Smear Upload
    "upload.title": "Blood Smear Analysis",
    "upload.subtitle": "Upload a peripheral blood smear microscopy image for automated screening & Grad-CAM explainability",
    "upload.singleMode": "Single Test",
    "upload.panelMode": "Comprehensive Panel",
    "upload.trySample": "Try Sample Smear",
    "upload.captureCamera": "Use Microscope Camera",
    "upload.dropHint": "Drop microscopy image here or click to browse",
    "upload.analyzeBtn": "Run Blood Smear Analysis",
    "upload.analyzing": "Analyzing smear...",
    "upload.lowCertaintyTitle": "Inconclusive / Manual Pathologist Review Recommended",
    "upload.lowCertaintyDesc":
      "Model certainty is below high-confidence threshold. Please verify slide quality and confirm with manual microscopy.",
    "upload.gradcamTitle": "Explainable AI (Grad-CAM)",

    // Lung X-Ray
    "lung.title": "Chest X-Ray Screening",
    "lung.subtitle": "Automated thoracic radiograph screening for Pneumonia & Tuberculosis with Grad-CAM localization",
    "lung.trySample": "Try Sample Chest X-Ray",
    "lung.dropHint": "Drop chest X-ray image here or click to browse",
    "lung.analyzeBtn": "Analyze Chest X-Ray",
    "lung.analyzing": "Analyzing radiograph...",

    // History & Patient Timeline
    "history.title": "Screening History",
    "history.subtitle": "Audit log of blood smear and chest X-ray analyses with patient longitudinal tracking",
    "history.allModalities": "All Modalities",
    "history.bloodSmear": "Blood Smear",
    "history.lungXray": "Lung X-Ray",
    "history.allRisks": "All Risk Levels",
    "history.exportCsv": "Export CSV",
    "history.timeline": "Timeline",
    "history.noRecords": "No screening records match the current filters.",

    "timeline.title": "Patient Longitudinal Timeline",
    "timeline.confidenceTrend": "Confidence Trend Over Time",
    "timeline.loading": "Loading patient history...",

    // AI & Validation Page
    "models.title": "AI Architecture & Clinical Validation",
    "models.subtitle": "Two-stage diagnostic pipeline, quality gates, Grad-CAM explainability, and operational boundaries",
    "models.pipelineTitle": "Two-Stage Diagnostic Pipeline",
    "models.conditionsTitle": "Supported Modalities & Target Classes",
    "models.qualityTitle": "Automated Pre-Analysis Quality Gates",
    "models.xaiTitle": "Explainable AI (Grad-CAM Layer 4)",
    "models.limitationsTitle": "Clinical Limitations & Intended Use",
  },
  bn: {
    // Navigation & Chrome
    "nav.brandTagline": "ক্লিনিক্যাল এআই স্ক্রিনিং",
    "nav.dashboard": "ড্যাশবোর্ড",
    "nav.bloodSmear": "ব্লাড স্মিয়ার",
    "nav.lungXray": "ফুসফুসের এক্স-রে",
    "nav.history": "ইতিহাস",
    "nav.models": "এআই ও যাচাইকরণ",
    "nav.serverApi": "সার্ভার এপিআই",
    "nav.lightMode": "লাইট মোড",
    "nav.darkMode": "ডার্ক মোড",
    "nav.language": "English (EN)",
    "nav.languageTitle": "ভাষা ইংরেজিতে পরিবর্তন করুন",

    // Clinical Disclaimer
    "disclaimer.badge": "ক্লিনিক্যাল সিদ্ধান্ত সহায়তা",
    "disclaimer.text":
      "BioLens এআই ফলাফল শুধুমাত্র প্রাথমিক স্ক্রিনিং ও সিদ্ধান্ত সহায়তার জন্য। চূড়ান্ত রোগ নির্ণয়ের আগে অবশ্যই একজন যোগ্য চিকিৎসক বা প্যাথলজিস্টের মাধ্যমে যাচাই করুন।",

    // Common
    "common.loading": "লোড হচ্ছে...",
    "common.loadingPage": "ক্লিনিক্যাল মডিউল লোড হচ্ছে...",
    "common.error": "একটি ত্রুটি ঘটেছে",
    "common.confidence": "আত্মবিশ্বাসের হার",
    "common.riskLevel": "ঝুঁকির মাত্রা",
    "common.certainty": "নির্ণয়ের নিশ্চয়তা",
    "common.patientName": "রোগীর নাম",
    "common.patientPhone": "ফোন নম্বর",
    "common.downloadReport": "পিডিএফ রিপোর্ট ডাউনলোড",
    "common.close": "বন্ধ করুন",

    // Dashboard
    "dashboard.title": "ক্লিনিক্যাল সারসংক্ষেপ",
    "dashboard.subtitle": "রক্ত পরীক্ষা ও বক্ষের এক্স-রে জুড়ে মাল্টি-মডাল ডায়াগনস্টিক স্ক্রিনিং",
    "dashboard.totalTests": "মোট পরীক্ষা",
    "dashboard.malaria": "ম্যালেরিয়া",
    "dashboard.anemia": "রক্তশূন্যতা (অ্যানিমিয়া)",
    "dashboard.leukemia": "লিউকেমিয়া",
    "dashboard.lungXray": "ফুসফুসের এক্স-রে",
    "dashboard.recentTitle": "সর্বশেষ পরীক্ষার ফলাফল",
    "dashboard.quickActions": "দ্রুত কার্যক্রম",
    "dashboard.startBlood": "ব্লাড স্মিয়ার পরীক্ষা করুন",
    "dashboard.startLung": "চেস্ট এক্স-রে পরীক্ষা করুন",
    "dashboard.viewModels": "এআই আর্কিটেকচার ও যাচাইকরণ",

    // Blood Smear Upload
    "upload.title": "ব্লাড স্মিয়ার বিশ্লেষণ",
    "upload.subtitle": "স্বয়ংক্রিয় স্ক্রিনিং এবং Grad-CAM ব্যাখ্যার জন্য রক্তের স্মিয়ার মাইক্রোস্কোপি ছবি আপলোড করুন",
    "upload.singleMode": "একক পরীক্ষা",
    "upload.panelMode": "সম্পূর্ণ প্যানেল",
    "upload.trySample": "নমুনা স্মিয়ার ব্যবহার করুন",
    "upload.captureCamera": "মাইক্রোস্কোপ ক্যামেরা ব্যবহার করুন",
    "upload.dropHint": "এখানে মাইক্রোস্কোপি ছবি ড্রপ করুন বা ব্রাউজ করতে ক্লিক করুন",
    "upload.analyzeBtn": "ব্লাড স্মিয়ার বিশ্লেষণ শুরু করুন",
    "upload.analyzing": "স্মিয়ার বিশ্লেষণ চলছে...",
    "upload.lowCertaintyTitle": "অনিশ্চিত ফলাফল / প্যাথলজিস্টের পর্যালোচনা সুপারিশকৃত",
    "upload.lowCertaintyDesc":
      "মডেলের নিশ্চয়তা উচ্চ-মানের সীমার নিচে। অনুগ্রহ করে স্লাইডের মান যাচাই করুন এবং ম্যানুয়াল মাইক্রোস্কোপির মাধ্যমে নিশ্চিত হোন।",
    "upload.gradcamTitle": "ব্যাখ্যাযোগ্য এআই (Grad-CAM)",

    // Lung X-Ray
    "lung.title": "চেস্ট এক্স-রে স্ক্রিনিং",
    "lung.subtitle": "Grad-CAM লোকালাইজেশনসহ নিউমোনিয়া ও যক্ষ্মা (TB) স্ক্রিনিং",
    "lung.trySample": "নমুনা এক্স-রে ব্যবহার করুন",
    "lung.dropHint": "এখানে চেস্ট এক্স-রে ছবি ড্রপ করুন বা ব্রাউজ করতে ক্লিক করুন",
    "lung.analyzeBtn": "চেস্ট এক্স-রে বিশ্লেষণ করুন",
    "lung.analyzing": "এক্স-রে বিশ্লেষণ চলছে...",

    // History & Patient Timeline
    "history.title": "পরীক্ষার ইতিহাস",
    "history.subtitle": "রোগীর ধারাবাহিক ট্র্যাকিংসহ ব্লাড স্মিয়ার ও চেস্ট এক্স-রে ফলাফলের লগ",
    "history.allModalities": "সব ধরন",
    "history.bloodSmear": "ব্লাড স্মিয়ার",
    "history.lungXray": "ফুসফুসের এক্স-রে",
    "history.allRisks": "সব ঝুঁকির মাত্রা",
    "history.exportCsv": "CSV ডাউনলোড",
    "history.timeline": "টাইমলাইন",
    "history.noRecords": "বর্তমান ফিল্টারের সাথে কোনো রেকর্ড পাওয়া যায়নি।",

    "timeline.title": "রোগীর ধারাবাহিক টাইমলাইন",
    "timeline.confidenceTrend": "সময়ের সাথে কনফিডেন্স ট্রেন্ড",
    "timeline.loading": "রোগীর ইতিহাস লোড হচ্ছে...",

    // AI & Validation Page
    "models.title": "এআই আর্কিটেকচার ও ক্লিনিক্যাল যাচাইকরণ",
    "models.subtitle": "দ্বি-স্তরীয় ডায়াগনস্টিক পাইপলাইন, কোয়ালিটি গেট, Grad-CAM ব্যাখ্যা এবং সীমাবদ্ধতা",
    "models.pipelineTitle": "দ্বি-স্তরীয় ডায়াগনস্টিক পাইপলাইন",
    "models.conditionsTitle": "সমর্থিত রোগ ও পরীক্ষার ধরন",
    "models.qualityTitle": "স্বয়ংক্রিয় প্রি-অ্যানালাইসিস কোয়ালিটি গেট",
    "models.xaiTitle": "ব্যাখ্যাযোগ্য এআই (Grad-CAM লেয়ার ৪)",
    "models.limitationsTitle": "ক্লিনিক্যাল সীমাবদ্ধতা ও ব্যবহারের ক্ষেত্র",
  },
};

const LanguageContext = createContext(undefined);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    try {
      const saved = localStorage.getItem("biolens_lang");
      if (saved === "en" || saved === "bn") return saved;
    } catch {}
    return "en";
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem("biolens_lang", lang);
    } catch {}
  }, [lang]);

  const toggleLang = useCallback(() => {
    setLang((prev) => (prev === "en" ? "bn" : "en"));
  }, []);

  const t = useCallback(
    (key, fallback) => {
      return translations[lang]?.[key] ?? translations.en?.[key] ?? fallback ?? key;
    },
    [lang]
  );

  return React.createElement(
    LanguageContext.Provider,
    { value: { lang, setLang, toggleLang, t } },
    children
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      lang: "en",
      setLang: () => {},
      toggleLang: () => {},
      t: (key, fallback) => translations.en?.[key] ?? fallback ?? key,
    };
  }
  return ctx;
}
